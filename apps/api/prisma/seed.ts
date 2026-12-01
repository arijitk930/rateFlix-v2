/**
 * Demo data for the live site: a handful of users with ratings, reviews,
 * likes and follows on real (TMDB) movies, so the community features aren't
 * empty on first visit.
 *
 * Idempotent: demo accounts (emails ending in @demo.rateflix.app) are deleted
 * and recreated; nothing else is touched.
 *
 *   pnpm --filter @rateflix/api db:seed
 */
import { hashPassword } from "../src/lib/password";
import { prisma } from "../src/lib/prisma";
import { ensureMovie, refreshMovieStats } from "../src/modules/library/movie-store";
import { getMovieList } from "../src/modules/movies/movies.service";

const DEMO_DOMAIN = "demo.rateflix.app";
const PASSWORD = process.env.SEED_PASSWORD ?? "rateflix-demo";

const USERS = [
  {
    username: "maya_reels",
    displayName: "Maya Chen",
    bio: "Festival regular. Slow cinema apologist.",
  },
  {
    username: "popcorn_raj",
    displayName: "Raj Patel",
    bio: "Blockbusters, big screens, bigger popcorn.",
  },
  {
    username: "noir_nadia",
    displayName: "Nadia Okafor",
    bio: "If it's shot in shadows, I'm watching it.",
  },
  {
    username: "leo_frames",
    displayName: "Leo Martins",
    bio: "Cinematography nerd. Will pause to admire a shot.",
  },
  {
    username: "sam_watches",
    displayName: "Sam Rivera",
    bio: "Trying to watch every Best Picture winner.",
  },
  {
    username: "ivy_reviews",
    displayName: "Ivy Laurent",
    bio: "Honest takes, no spoilers (unless flagged).",
  },
];

const REVIEWS: Record<"high" | "mid" | "low", string[]> = {
  high: [
    "Every department firing on all cylinders — the score alone carries whole scenes. Rewatched it the same week.",
    "Rare film that trusts its audience. Patient, confident and genuinely moving by the final act.",
    "The performances are so lived-in you forget you're watching actors. An easy recommendation.",
    "Visually stunning and emotionally earned. I still think about that last shot.",
  ],
  mid: [
    "Great first half, but the third act rushes everything it spent an hour setting up. Still worth a watch.",
    "Solid craft and a strong lead, though it plays it a little too safe for my taste.",
    "Fun while it lasts. Not much stays with you afterwards, but it never drags.",
  ],
  low: [
    "Gorgeous trailer, muddled movie. The tone swings wildly and none of the characters land.",
    "Too long by forty minutes and somehow still underwritten. A few good moments can't save it.",
  ],
};

/** Small deterministic PRNG so the demo looks the same every time it's seeded. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function main() {
  const random = mulberry32(2026);
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]!;

  console.log("Removing previous demo users…");
  await prisma.user.deleteMany({ where: { email: { endsWith: `@${DEMO_DOMAIN}` } } });

  console.log("Fetching movies from TMDB…");
  const lists = await Promise.all([getMovieList("popular", 1), getMovieList("top_rated", 1)]);
  const catalog = [...new Map(lists.flatMap((l) => l.results).map((m) => [m.id, m])).values()];
  for (const movie of catalog) await ensureMovie(movie.id);
  console.log(`  ${catalog.length} movies stored`);

  const passwordHash = await hashPassword(PASSWORD);
  const users = [];
  for (const u of USERS) {
    users.push(
      await prisma.user.create({
        data: {
          ...u,
          email: `${u.username}@${DEMO_DOMAIN}`,
          passwordHash,
          emailVerifiedAt: new Date(),
        },
      }),
    );
  }

  const touched = new Set<number>();
  const reviewIds: { id: string; authorId: string }[] = [];
  const now = Date.now();

  for (const user of users) {
    const count = 12 + Math.floor(random() * 10);
    const movies = [...catalog].sort(() => random() - 0.5).slice(0, count);
    for (const movie of movies) {
      // Centre each score on TMDB's average with some personal taste noise.
      const score = Math.max(1, Math.min(10, Math.round(movie.voteAverage + (random() - 0.5) * 4)));
      const daysAgo = Math.floor(random() * 330);
      const at = new Date(now - daysAgo * 86_400_000);
      await prisma.rating.create({
        data: { userId: user.id, movieId: movie.id, score, watchedOn: at, createdAt: at },
      });
      touched.add(movie.id);

      if (random() < 0.3) {
        const tone = score >= 8 ? "high" : score >= 5 ? "mid" : "low";
        const review = await prisma.review.create({
          data: {
            userId: user.id,
            movieId: movie.id,
            body: pick(REVIEWS[tone]),
            hasSpoilers: random() < 0.15,
            createdAt: new Date(at.getTime() + 3_600_000),
          },
        });
        reviewIds.push({ id: review.id, authorId: user.id });
      }
    }
  }

  // Everyone follows two or three others.
  for (const user of users) {
    const others = users.filter((u) => u.id !== user.id).sort(() => random() - 0.5);
    await prisma.follow.createMany({
      data: others.slice(0, 2 + Math.floor(random() * 2)).map((o) => ({
        followerId: user.id,
        followingId: o.id,
      })),
    });
  }

  // Sprinkle likes on reviews (never on your own).
  for (const review of reviewIds) {
    const likers = users.filter((u) => u.id !== review.authorId && random() < 0.35);
    if (likers.length === 0) continue;
    await prisma.reviewLike.createMany({
      data: likers.map((u) => ({ userId: u.id, reviewId: review.id })),
    });
    await prisma.review.update({ where: { id: review.id }, data: { likeCount: likers.length } });
  }

  console.log("Recomputing community scores…");
  for (const movieId of touched) {
    await prisma.$transaction((tx) => refreshMovieStats(tx, movieId));
  }

  const [ratings, reviews] = await Promise.all([
    prisma.rating.count({ where: { user: { email: { endsWith: `@${DEMO_DOMAIN}` } } } }),
    prisma.review.count({ where: { user: { email: { endsWith: `@${DEMO_DOMAIN}` } } } }),
  ]);
  console.log(
    `Done: ${users.length} users, ${ratings} ratings, ${reviews} reviews, ${touched.size} movies.\n` +
      `Sign in as e.g. ${users[0]!.email} / ${PASSWORD}`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
