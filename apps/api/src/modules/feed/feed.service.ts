import type { CursorPage, CursorQuery, FeedItem } from "@rateflix/shared";
import { z } from "zod";
import { decodeCursor, encodeCursor } from "../../lib/cursor";
import { prisma } from "../../lib/prisma";
import { reviewInclude, toReviews, toUserSummary, userSummarySelect } from "../library/mappers";
import { toSnapshot } from "../library/movie-store";

const FeedCursorSchema = z.object({ t: z.iso.datetime() });

/**
 * Activity from people the user follows: ratings (by last change) and reviews
 * (by creation), merged newest first. Each source is fetched with `limit + 1`
 * rows before the cursor time, merged, and cut to `limit`.
 */
export async function getFeed(
  userId: string,
  { cursor, limit }: CursorQuery,
): Promise<CursorPage<FeedItem>> {
  const before = decodeCursor(FeedCursorSchema, cursor);
  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    select: { followingId: true },
  });
  const authorIds = following.map((f) => f.followingId);
  if (authorIds.length === 0) return { items: [], nextCursor: null };

  const beforeDate = before ? new Date(before.t) : undefined;

  const [ratings, reviewRows] = await Promise.all([
    prisma.rating.findMany({
      where: { userId: { in: authorIds }, ...(beforeDate && { updatedAt: { lt: beforeDate } }) },
      include: { movie: true, user: { select: userSummarySelect } },
      orderBy: { updatedAt: "desc" },
      take: limit + 1,
    }),
    prisma.review.findMany({
      where: { userId: { in: authorIds }, ...(beforeDate && { createdAt: { lt: beforeDate } }) },
      include: reviewInclude(userId),
      orderBy: { createdAt: "desc" },
      take: limit + 1,
    }),
  ]);
  const reviews = await toReviews(prisma, reviewRows);

  const merged: FeedItem[] = [
    ...ratings.map((r): FeedItem => ({
      type: "rating",
      at: r.updatedAt.toISOString(),
      user: toUserSummary(r.user),
      movie: toSnapshot(r.movie),
      score: r.score,
    })),
    ...reviews.map((review): FeedItem => ({
      type: "review",
      at: review.createdAt,
      user: review.author,
      movie: review.movie,
      review,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const items = merged.slice(0, limit);
  const last = items.at(-1);
  return {
    items,
    nextCursor: merged.length > limit && last ? encodeCursor({ t: last.at }) : null,
  };
}
