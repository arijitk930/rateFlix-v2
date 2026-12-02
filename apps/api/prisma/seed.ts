/**
 * Demo data for testing and the live demo: users with ratings, reviews,
 * likes and follows on real (TMDB) movies.
 *
 * - 10 demo users, all with the same password (SEED_PASSWORD, default below)
 * - 8 "featured" films (today's trending) each get 6–7 film-specific reviews,
 *   enough for an AI summary; with GROQ_API_KEY the reviews are written by the
 *   model from the official synopsis (spoiler-free), otherwise from templates
 * - one spoiler-flagged review per featured film (tests the blur, and that
 *   summaries leave spoilers out)
 * - ratings across ~55 films, extra reviews, likes and follows
 *
 * Idempotent: only accounts ending in @demo.rateflix.app are deleted and
 * recreated; real users are never touched.
 *
 *   pnpm --filter @rateflix/api db:seed
 */
import type { MovieDetail, MovieSummary } from "@rateflix/shared";
import { z } from "zod";
import { completeJson, isAiEnabled } from "../src/lib/ai";
import { hashPassword } from "../src/lib/password";
import { prisma } from "../src/lib/prisma";
import { ensureMovie, refreshMovieStats } from "../src/modules/library/movie-store";
import { getMovie, getMovieList } from "../src/modules/movies/movies.service";

const DEMO_DOMAIN = "demo.rateflix.app";
const PASSWORD = process.env.SEED_PASSWORD ?? "rateflix-demo";
const FEATURED_COUNT = 8;

const USERS = [
  {
    username: "maya_reels",
    displayName: "Maya Chen",
    bio: "Festival regular. Slow cinema apologist.",
    taste: 0.4,
  },
  {
    username: "popcorn_raj",
    displayName: "Raj Patel",
    bio: "Blockbusters, big screens, bigger popcorn.",
    taste: 0.8,
  },
  {
    username: "noir_nadia",
    displayName: "Nadia Okafor",
    bio: "If it's shot in shadows, I'm watching it.",
    taste: -0.3,
  },
  {
    username: "leo_frames",
    displayName: "Leo Martins",
    bio: "Cinematography nerd. Will pause to admire a shot.",
    taste: 0.2,
  },
  {
    username: "sam_watches",
    displayName: "Sam Rivera",
    bio: "Trying to watch every Best Picture winner.",
    taste: 0,
  },
  {
    username: "ivy_reviews",
    displayName: "Ivy Laurent",
    bio: "Honest takes, no spoilers (unless flagged).",
    taste: -0.6,
  },
  {
    username: "kenji_cuts",
    displayName: "Kenji Watanabe",
    bio: "Editor by day. I notice every cut.",
    taste: -0.1,
  },
  {
    username: "ava_sundays",
    displayName: "Ava Thompson",
    bio: "Sunday double features and too much tea.",
    taste: 0.6,
  },
  {
    username: "omar_scores",
    displayName: "Omar Haddad",
    bio: "Here for the soundtracks, staying for the stories.",
    taste: 0.3,
  },
  {
    username: "lena_lights",
    displayName: "Lena Fischer",
    bio: "Horror first, questions later.",
    taste: -0.2,
  },
];

const TEMPLATE_REVIEWS: Record<"high" | "mid" | "low", string[]> = {
  high: [
    "Every department firing on all cylinders — the score alone carries whole scenes. Rewatched it the same week.",
    "Rare film that trusts its audience. Patient, confident and genuinely moving by the final act.",
    "The performances are so lived-in you forget you're watching actors. An easy recommendation.",
    "Visually stunning and emotionally earned. I still think about that last shot.",
    "Sharp writing, a cast at the top of their game and pacing that never lets go. Loved it.",
  ],
  mid: [
    "Great first half, but the third act rushes everything it spent an hour setting up. Still worth a watch.",
    "Solid craft and a strong lead, though it plays it a little too safe for my taste.",
    "Fun while it lasts. Not much stays with you afterwards, but it never drags.",
    "Some brilliant set pieces stitched together by a fairly ordinary script.",
  ],
  low: [
    "Gorgeous trailer, muddled movie. The tone swings wildly and none of the characters land.",
    "Too long by forty minutes and somehow still underwritten. A few good moments can't save it.",
    "Loud, busy and strangely weightless. I checked my watch more than once.",
  ],
};

const SPOILER_REVIEW =
  "I didn't see the final reveal coming at all, and it completely reframes what the first hour was really about. The last scene hits even harder once you know who was behind everything.";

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

const random = mulberry32(2026);
const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]!;
const shuffle = <T>(items: T[]) => [...items].sort(() => random() - 0.5);
const clampScore = (n: number) => Math.max(1, Math.min(10, Math.round(n)));
const tone = (score: number) => (score >= 8 ? "high" : score >= 5 ? "mid" : "low");

const GeneratedReviews = z.object({
  reviews: z
    .array(
      z.object({
        score: z.number().int().min(1).max(10),
        text: z.string().trim().min(40).max(700),
      }),
    )
    .min(4)
    .max(8),
});

/** Film-specific, spoiler-free reviews written from the synopsis (falls back to templates). */
async function writeReviews(
  movie: MovieDetail,
  count: number,
): Promise<{ score: number; text: string }[]> {
  if (isAiEnabled && movie.overview) {
    try {
      const { reviews } = await completeJson({
        schema: GeneratedReviews,
        model: "quality",
        maxTokens: 1800,
        temperature: 0.9,
        system: `You write realistic, varied audience reviews for a film website's demo data.
Write exactly ${count} reviews from different people with distinct voices.
Mix opinions: some love it, some think it's fine, at least one is disappointed. Scores (1-10) must match each review's tone.
Each review is 2-4 sentences about concrete things: performances, direction, pacing, visuals, score, writing.
Never reveal plot twists or the ending; only use what the official premise says.
Return only JSON: {"reviews": [{"score": number, "text": string}]}`,
        user: `Film: ${movie.title}${movie.year ? ` (${movie.year})` : ""}
Genres: ${movie.genres.map((g) => g.name).join(", ") || "unknown"}
Official premise: ${movie.overview}`,
      });
      return reviews.slice(0, count);
    } catch (err) {
      console.warn(
        `  ! AI reviews failed for "${movie.title}", using templates:`,
        (err as Error).message,
      );
    }
  }
  return Array.from({ length: count }, () => {
    const score = clampScore(movie.voteAverage + (random() - 0.5) * 5);
    return { score, text: pick(TEMPLATE_REVIEWS[tone(score)]) };
  });
}

async function main() {
  console.log("Removing previous demo users…");
  await prisma.user.deleteMany({ where: { email: { endsWith: `@${DEMO_DOMAIN}` } } });

  console.log("Fetching movies from TMDB…");
  const [trending, popular, topRated] = await Promise.all([
    getMovieList("trending", 1),
    getMovieList("popular", 1),
    getMovieList("top_rated", 1),
  ]);
  const catalog: MovieSummary[] = [
    ...new Map(
      [...trending.results, ...popular.results, ...topRated.results].map((m) => [m.id, m]),
    ).values(),
  ];
  for (const movie of catalog) await ensureMovie(movie.id);
  console.log(`  ${catalog.length} movies stored`);

  const passwordHash = await hashPassword(PASSWORD);
  const users = [];
  for (const { taste: _taste, ...u } of USERS) {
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
  const tasteOf = new Map(USERS.map((u) => [u.username, u.taste]));

  const now = Date.now();
  // Always in the past: between 1 and max+1 days ago, at a realistic time of day.
  const daysAgo = (max: number) => new Date(now - (1 + random() * max) * 86_400_000);
  const touched = new Set<number>();
  const rated = new Set<string>();
  const reviewIds: { id: string; authorId: string }[] = [];

  async function addRating(userId: string, movieId: number, score: number, at: Date) {
    const key = `${userId}:${movieId}`;
    if (rated.has(key)) return;
    rated.add(key);
    // updatedAt explicitly too: otherwise every seeded rating looks "just changed" (feeds sort by it).
    await prisma.rating.create({
      data: { userId, movieId, score, watchedOn: at, createdAt: at, updatedAt: at },
    });
    touched.add(movieId);
  }
  async function addReview(
    userId: string,
    movieId: number,
    body: string,
    hasSpoilers: boolean,
    at: Date,
  ) {
    const postedAt = new Date(at.getTime() + 3_600_000); // an hour after watching, still in the past
    const review = await prisma.review.create({
      data: { userId, movieId, body, hasSpoilers, createdAt: postedAt, updatedAt: postedAt },
    });
    reviewIds.push({ id: review.id, authorId: userId });
    touched.add(movieId);
  }

  // ── Featured films: enough reviews for an AI summary ──
  const featured = trending.results
    .filter((m) => m.overview && m.posterPath)
    .slice(0, FEATURED_COUNT);
  console.log(
    `Writing reviews for ${featured.length} featured films${isAiEnabled ? " with AI" : " from templates"}…`,
  );
  for (const summary of featured) {
    const movie = await getMovie(summary.id);
    const reviewers = shuffle(users);
    const count = 6 + Math.floor(random() * 2);
    const reviews = await writeReviews(movie, count);

    for (const [i, review] of reviews.entries()) {
      const user = reviewers[i]!;
      const at = daysAgo(45);
      await addRating(user.id, movie.id, review.score, at);
      await addReview(user.id, movie.id, review.text, false, at);
    }
    // One spoiler-flagged review from someone else.
    const spoiler = reviewers[reviews.length]!;
    const at = daysAgo(20);
    await addRating(spoiler.id, movie.id, clampScore(movie.voteAverage + 1), at);
    await addReview(spoiler.id, movie.id, SPOILER_REVIEW, true, at);
    console.log(`  ${movie.title}: ${reviews.length} reviews + 1 spoiler`);
  }

  // ── Everyone else: ratings across the catalog, some short reviews ──
  for (const user of users) {
    const bias = tasteOf.get(user.username) ?? 0;
    const picks = shuffle(catalog).slice(0, 18 + Math.floor(random() * 12));
    for (const movie of picks) {
      if (rated.has(`${user.id}:${movie.id}`)) continue;
      const score = clampScore(movie.voteAverage + bias + (random() - 0.5) * 4);
      const at = daysAgo(330);
      await addRating(user.id, movie.id, score, at);
      if (random() < 0.2)
        await addReview(user.id, movie.id, pick(TEMPLATE_REVIEWS[tone(score)]), false, at);
    }
  }

  // Everyone follows three or four others.
  for (const user of users) {
    const others = shuffle(users.filter((u) => u.id !== user.id));
    await prisma.follow.createMany({
      data: others
        .slice(0, 3 + Math.floor(random() * 2))
        .map((o) => ({ followerId: user.id, followingId: o.id })),
    });
  }

  // Likes on reviews (never your own).
  for (const review of reviewIds) {
    const likers = users.filter((u) => u.id !== review.authorId && random() < 0.4);
    if (likers.length === 0) continue;
    await prisma.reviewLike.createMany({
      data: likers.map((u) => ({ userId: u.id, reviewId: review.id })),
    });
    // Raw SQL so the like count does not bump updatedAt (which would read as "edited").
    await prisma.$executeRaw`UPDATE "reviews" SET "likeCount" = ${likers.length} WHERE "id" = ${review.id}::uuid`;
  }

  // Prisma always stamps @updatedAt with "now" on create; backdate it to match createdAt,
  // so seeded ratings and reviews don't look freshly changed or edited.
  const demoIds = users.map((u) => u.id);
  await prisma.$executeRaw`UPDATE "ratings" SET "updatedAt" = "createdAt" WHERE "userId" = ANY(${demoIds}::uuid[])`;
  await prisma.$executeRaw`UPDATE "reviews" SET "updatedAt" = "createdAt" WHERE "userId" = ANY(${demoIds}::uuid[])`;

  console.log("Recomputing community scores…");
  for (const movieId of touched) {
    await prisma.$transaction((tx) => refreshMovieStats(tx, movieId));
  }
  // Summaries of the old demo reviews are stale now; they regenerate on next view.
  await prisma.aiSummary.deleteMany({ where: { movieId: { in: [...touched] } } });

  const demo = { user: { email: { endsWith: `@${DEMO_DOMAIN}` } } };
  const [ratings, reviews] = await Promise.all([
    prisma.rating.count({ where: demo }),
    prisma.review.count({ where: demo }),
  ]);

  console.log(
    `\nDone: ${users.length} users, ${ratings} ratings, ${reviews} reviews, ${touched.size} movies.`,
  );
  console.log(`Featured films (AI summaries ready to generate):`);
  for (const m of featured) console.log(`  /movie/${m.id}  ${m.title}`);
  console.log(`\nSign in with any of these (password for all: ${PASSWORD}):`);
  for (const u of users) console.log(`  ${u.email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
