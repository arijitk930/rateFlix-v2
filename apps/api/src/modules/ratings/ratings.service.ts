import type {
  CursorPage,
  CursorQuery,
  MyRating,
  RateMovieResponse,
  RatingEntry,
} from "@rateflix/shared";
import { z } from "zod";
import type { Rating } from "../../generated/prisma/client";
import { decodeCursor, paginate } from "../../lib/cursor";
import { prisma } from "../../lib/prisma";
import {
  ensureMovie,
  getCommunityScore,
  lockMovie,
  refreshMovieStats,
  toSnapshot,
} from "../library/movie-store";
import { findUserIdOrThrow } from "../library/lookup";

export function toMyRating(rating: Rating): MyRating {
  return {
    score: rating.score,
    watchedOn: rating.watchedOn ? rating.watchedOn.toISOString().slice(0, 10) : null,
    updatedAt: rating.updatedAt.toISOString(),
  };
}

const toDate = (value: string | null | undefined) => (value ? new Date(value) : null);

/** Create or change the user's rating and recompute the community score atomically. */
export async function rateMovie(
  userId: string,
  movieId: number,
  input: { score: number; watchedOn?: string | null | undefined },
): Promise<RateMovieResponse> {
  await ensureMovie(movieId);
  return prisma.$transaction(async (tx) => {
    await lockMovie(tx, movieId);
    const rating = await tx.rating.upsert({
      where: { userId_movieId: { userId, movieId } },
      create: { userId, movieId, score: input.score, watchedOn: toDate(input.watchedOn) },
      update: {
        score: input.score,
        // Omitted means "leave as is"; null clears it.
        ...(input.watchedOn !== undefined && { watchedOn: toDate(input.watchedOn) }),
      },
    });
    await refreshMovieStats(tx, movieId);
    return { rating: toMyRating(rating), community: await getCommunityScore(movieId, tx) };
  });
}

/** Idempotent: removing a rating that doesn't exist is fine. */
export async function removeRating(userId: string, movieId: number) {
  return prisma.$transaction(async (tx) => {
    await lockMovie(tx, movieId);
    await tx.rating.deleteMany({ where: { userId, movieId } });
    await refreshMovieStats(tx, movieId);
    return { community: await getCommunityScore(movieId, tx) };
  });
}

const RatingCursorSchema = z.object({ t: z.iso.datetime(), id: z.number().int() });

/** A user's ratings, most recently rated first. */
export async function listUserRatings(
  username: string,
  { cursor, limit }: CursorQuery,
): Promise<CursorPage<RatingEntry>> {
  const userId = await findUserIdOrThrow(username);
  const after = decodeCursor(RatingCursorSchema, cursor);

  const rows = await prisma.rating.findMany({
    where: {
      userId,
      ...(after && {
        OR: [
          { updatedAt: { lt: new Date(after.t) } },
          { updatedAt: new Date(after.t), movieId: { lt: after.id } },
        ],
      }),
    },
    include: { movie: true },
    orderBy: [{ updatedAt: "desc" }, { movieId: "desc" }],
    take: limit + 1,
  });

  const page = paginate(rows, limit, (r) => ({ t: r.updatedAt.toISOString(), id: r.movieId }));
  return {
    items: page.items.map((r) => ({ ...toMyRating(r), movie: toSnapshot(r.movie) })),
    nextCursor: page.nextCursor,
  };
}
