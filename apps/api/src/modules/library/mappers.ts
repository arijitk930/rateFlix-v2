import type { Review, UserSummary } from "@rateflix/shared";
import type { Prisma, User } from "../../generated/prisma/client";
import { toSnapshot } from "./movie-store";

export const userSummarySelect = {
  username: true,
  displayName: true,
  avatarUrl: true,
} as const satisfies Prisma.UserSelect;

export function toUserSummary(
  user: Pick<User, "username" | "displayName" | "avatarUrl">,
): UserSummary {
  return { username: user.username, displayName: user.displayName, avatarUrl: user.avatarUrl };
}

/** A UUID no user can have; signed-out viewers match no likes. */
export const NOBODY = "00000000-0000-0000-0000-000000000000";

/**
 * Everything needed to render a review card. The `likes` relation is filtered
 * to the viewer (0 or 1 rows), which gives likedByMe without an extra query.
 */
export function reviewInclude(viewerId: string | undefined) {
  return {
    user: { select: { ...userSummarySelect, id: true } },
    movie: true,
    likes: { where: { userId: viewerId ?? NOBODY }, select: { userId: true } },
  } satisfies Prisma.ReviewInclude;
}

export type ReviewRow = Prisma.ReviewGetPayload<{ include: ReturnType<typeof reviewInclude> }>;

/**
 * Attach each author's rating of the reviewed movie in one query, then map
 * rows to the public Review shape.
 */
export async function toReviews(
  client: Prisma.TransactionClient,
  rows: ReviewRow[],
): Promise<Review[]> {
  if (rows.length === 0) return [];
  const ratings = await client.rating.findMany({
    where: { OR: rows.map((r) => ({ userId: r.userId, movieId: r.movieId })) },
    select: { userId: true, movieId: true, score: true },
  });
  const scoreOf = new Map(ratings.map((r) => [`${r.userId}:${r.movieId}`, r.score]));

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    hasSpoilers: row.hasSpoilers,
    likeCount: row.likeCount,
    likedByMe: row.likes.length > 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    author: toUserSummary(row.user),
    authorRating: scoreOf.get(`${row.userId}:${row.movieId}`) ?? null,
    movie: toSnapshot(row.movie),
  }));
}
