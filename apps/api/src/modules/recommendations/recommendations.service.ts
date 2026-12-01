import type { MovieSummary, Recommendations } from "@rateflix/shared";
import { prisma } from "../../lib/prisma";
import { toSnapshot } from "../library/movie-store";
import { getMovieList, getSimilarMovies } from "../movies/movies.service";

const SEED_COUNT = 3;
const RESULT_LIMIT = 20;
const LIKED_THRESHOLD = 7;

/**
 * "Because you rated X highly": take the user's top-rated recent movies, pull
 * TMDB's recommendations for each, drop anything they've already rated or
 * saved, and rank by how many seeds suggested it, then by TMDB rating
 * weighted by vote count. Falls back to trending for new users.
 */
export async function getRecommendations(userId: string): Promise<Recommendations> {
  const [seeds, rated, saved] = await Promise.all([
    prisma.rating.findMany({
      where: { userId, score: { gte: LIKED_THRESHOLD } },
      include: { movie: true },
      orderBy: [{ score: "desc" }, { updatedAt: "desc" }],
      take: SEED_COUNT,
    }),
    prisma.rating.findMany({ where: { userId }, select: { movieId: true } }),
    prisma.watchlistItem.findMany({ where: { userId }, select: { movieId: true } }),
  ]);

  const exclude = new Set([...rated, ...saved].map((r) => r.movieId));
  const notSeen = (m: MovieSummary) => !exclude.has(m.id) && m.posterPath !== null;

  if (seeds.length === 0) {
    const trending = await getMovieList("trending", 1);
    return { basedOn: [], results: trending.results.filter(notSeen).slice(0, RESULT_LIMIT) };
  }

  const lists = await Promise.allSettled(seeds.map((s) => getSimilarMovies(s.movieId)));
  const candidates = new Map<number, { movie: MovieSummary; hits: number }>();
  for (const list of lists) {
    if (list.status !== "fulfilled") continue;
    for (const movie of list.value.results.filter(notSeen)) {
      const entry = candidates.get(movie.id);
      if (entry) entry.hits += 1;
      else candidates.set(movie.id, { movie, hits: 1 });
    }
  }

  const quality = (m: MovieSummary) => m.voteAverage * Math.log10(m.voteCount + 10);
  const results = [...candidates.values()]
    .sort((a, b) => b.hits - a.hits || quality(b.movie) - quality(a.movie))
    .slice(0, RESULT_LIMIT)
    .map((c) => c.movie);

  return { basedOn: seeds.map((s) => toSnapshot(s.movie)), results };
}
