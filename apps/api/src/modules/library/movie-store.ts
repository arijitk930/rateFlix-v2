import type { CommunityScore, MovieSnapshot } from "@rateflix/shared";
import type { Movie, Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { getMovie } from "../movies/movies.service";

/** Snapshots older than this are refreshed from TMDB on the next interaction. */
const SNAPSHOT_MAX_AGE_MS = 7 * 86_400_000;

type Tx = Prisma.TransactionClient;

export function toSnapshot(movie: Movie): MovieSnapshot {
  return {
    id: movie.tmdbId,
    title: movie.title,
    posterPath: movie.posterPath,
    backdropPath: movie.backdropPath,
    year: movie.releaseYear,
  };
}

/**
 * Make sure a local snapshot of a TMDB movie exists before we attach ratings,
 * reviews or watchlist items to it. Throws 404 if TMDB doesn't know the id.
 */
export async function ensureMovie(tmdbId: number): Promise<Movie> {
  const existing = await prisma.movie.findUnique({ where: { tmdbId } });
  if (existing && Date.now() - existing.updatedAt.getTime() < SNAPSHOT_MAX_AGE_MS) {
    return existing;
  }

  const detail = await getMovie(tmdbId); // cached TMDB call; 404s propagate
  const data = {
    title: detail.title,
    posterPath: detail.posterPath,
    backdropPath: detail.backdropPath,
    releaseYear: detail.year,
    genres: detail.genres,
  };
  return prisma.movie.upsert({
    where: { tmdbId },
    create: { tmdbId, ...data },
    update: data,
  });
}

/**
 * Serialize writes that affect one movie's stats. The lock is released when
 * the surrounding transaction ends, so recomputing below is always exact even
 * when many people rate the same film at once.
 */
export async function lockMovie(tx: Tx, movieId: number) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${movieId}::bigint)`;
}

/**
 * Recompute a movie's community stats from source rows. Called inside the
 * same transaction (after lockMovie) as every rating/review write.
 */
export async function refreshMovieStats(tx: Tx, movieId: number) {
  await tx.$executeRaw`
    INSERT INTO "movie_stats" ("movieId", "ratingCount", "ratingSum", "reviewCount", "updatedAt")
    VALUES (
      ${movieId},
      (SELECT count(*) FROM "ratings" WHERE "movieId" = ${movieId}),
      (SELECT coalesce(sum("score"), 0) FROM "ratings" WHERE "movieId" = ${movieId}),
      (SELECT count(*) FROM "reviews" WHERE "movieId" = ${movieId}),
      now()
    )
    ON CONFLICT ("movieId") DO UPDATE SET
      "ratingCount" = EXCLUDED."ratingCount",
      "ratingSum"   = EXCLUDED."ratingSum",
      "reviewCount" = EXCLUDED."reviewCount",
      "updatedAt"   = now()`;
}

export function toCommunityScore(
  stats: { ratingCount: number; ratingSum: number } | null | undefined,
): CommunityScore {
  if (!stats || stats.ratingCount === 0) return { average: null, count: 0 };
  return {
    average: Math.round((stats.ratingSum / stats.ratingCount) * 10) / 10,
    count: stats.ratingCount,
  };
}

export async function getCommunityScore(movieId: number, client: Tx = prisma) {
  const stats = await client.movieStats.findUnique({ where: { movieId } });
  return toCommunityScore(stats);
}
