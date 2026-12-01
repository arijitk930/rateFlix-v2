import type { ImportLocalResult, MyMovieBadges, MyMovieState } from "@rateflix/shared";
import { isHttpError } from "http-errors";
import { prisma } from "../../lib/prisma";
import { ensureMovie, lockMovie, refreshMovieStats } from "../library/movie-store";
import { toMyRating } from "../ratings/ratings.service";
import { getMyReview } from "../reviews/reviews.service";

/** Everything personal about one movie, for the movie page. */
export async function getMyMovieState(userId: string, movieId: number): Promise<MyMovieState> {
  const [rating, saved, review] = await Promise.all([
    prisma.rating.findUnique({ where: { userId_movieId: { userId, movieId } } }),
    prisma.watchlistItem.findUnique({
      where: { userId_movieId: { userId, movieId } },
      select: { movieId: true },
    }),
    getMyReview(userId, movieId),
  ]);
  return { rating: rating ? toMyRating(rating) : null, inWatchlist: saved !== null, review };
}

/** Score and watchlist flags for a batch of movies (card badges in rows and grids). */
export async function getMyBadges(userId: string, movieIds: number[]): Promise<MyMovieBadges> {
  const [ratings, saved] = await Promise.all([
    prisma.rating.findMany({
      where: { userId, movieId: { in: movieIds } },
      select: { movieId: true, score: true },
    }),
    prisma.watchlistItem.findMany({
      where: { userId, movieId: { in: movieIds } },
      select: { movieId: true },
    }),
  ]);
  const scores = new Map(ratings.map((r) => [r.movieId, r.score]));
  const inList = new Set(saved.map((s) => s.movieId));
  return Object.fromEntries(
    movieIds.map((id) => [id, { score: scores.get(id) ?? null, inWatchlist: inList.has(id) }]),
  );
}

/** Run async work over items with at most `limit` in flight (be gentle with TMDB). */
async function mapWithLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      try {
        results[index] = { status: "fulfilled", value: await fn(items[index]!) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * One-time import of the v2 app's localStorage data. Existing server data
 * always wins: ratings the user already has are left untouched. Unknown movie
 * ids are skipped.
 */
export async function importLocal(
  userId: string,
  input: { watchlist: number[]; ratings: { movieId: number; score: number }[] },
): Promise<ImportLocalResult> {
  const ratingByMovie = new Map(input.ratings.map((r) => [r.movieId, r.score]));
  const watchIds = [...new Set(input.watchlist)];
  const allIds = [...new Set([...watchIds, ...ratingByMovie.keys()])];

  const ensured = await mapWithLimit(allIds, 4, ensureMovie);
  const known = new Set<number>();
  ensured.forEach((result, i) => {
    if (result.status === "fulfilled") known.add(allIds[i]!);
    else if (!isHttpError(result.reason) || result.reason.status !== 404) throw result.reason;
  });

  const watchToAdd = watchIds.filter((id) => known.has(id));
  const { count: watchImported } = await prisma.watchlistItem.createMany({
    data: watchToAdd.map((movieId) => ({ userId, movieId })),
    skipDuplicates: true,
  });

  const ratingsToAdd = [...ratingByMovie].filter(([id]) => known.has(id));
  let ratingsImported = 0;
  for (const [movieId, score] of ratingsToAdd) {
    ratingsImported += await prisma.$transaction(async (tx) => {
      await lockMovie(tx, movieId);
      const { count } = await tx.rating.createMany({
        data: [{ userId, movieId, score }],
        skipDuplicates: true,
      });
      if (count > 0) await refreshMovieStats(tx, movieId);
      return count;
    });
  }

  return {
    watchlist: { imported: watchImported, skipped: watchIds.length - watchImported },
    ratings: { imported: ratingsImported, skipped: ratingByMovie.size - ratingsImported },
  };
}
