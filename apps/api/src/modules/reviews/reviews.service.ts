import type { CursorPage, CursorQuery, Review } from "@rateflix/shared";
import createError from "http-errors";
import { z } from "zod";
import type { Prisma } from "../../generated/prisma/client";
import { decodeCursor, paginate, TimeCursorSchema } from "../../lib/cursor";
import { prisma } from "../../lib/prisma";
import { reviewInclude, toReviews } from "../library/mappers";
import { ensureMovie, lockMovie, refreshMovieStats } from "../library/movie-store";
import { findUserIdOrThrow } from "../library/lookup";

type ReviewSort = "recent" | "top";

const TopCursorSchema = TimeCursorSchema.extend({ l: z.number().int() });

function orderFor(sort: ReviewSort): Prisma.ReviewOrderByWithRelationInput[] {
  return sort === "top"
    ? [{ likeCount: "desc" }, { createdAt: "desc" }, { id: "desc" }]
    : [{ createdAt: "desc" }, { id: "desc" }];
}

/** Keyset condition for "rows after the cursor" in the given sort order. */
function afterCursor(sort: ReviewSort, cursor: string | undefined): Prisma.ReviewWhereInput {
  if (sort === "top") {
    const c = decodeCursor(TopCursorSchema, cursor);
    if (!c) return {};
    const t = new Date(c.t);
    return {
      OR: [
        { likeCount: { lt: c.l } },
        { likeCount: c.l, createdAt: { lt: t } },
        { likeCount: c.l, createdAt: t, id: { lt: c.id } },
      ],
    };
  }
  const c = decodeCursor(TimeCursorSchema, cursor);
  if (!c) return {};
  const t = new Date(c.t);
  return { OR: [{ createdAt: { lt: t } }, { createdAt: t, id: { lt: c.id } }] };
}

async function listReviews(
  where: Prisma.ReviewWhereInput,
  viewerId: string | undefined,
  { cursor, limit, sort = "recent" }: CursorQuery & { sort?: ReviewSort },
): Promise<CursorPage<Review>> {
  const rows = await prisma.review.findMany({
    where: { AND: [where, afterCursor(sort, cursor)] },
    include: reviewInclude(viewerId),
    orderBy: orderFor(sort),
    take: limit + 1,
  });
  const page = paginate(rows, limit, (r) => ({
    t: r.createdAt.toISOString(),
    id: r.id,
    ...(sort === "top" && { l: r.likeCount }),
  }));
  return { items: await toReviews(prisma, page.items), nextCursor: page.nextCursor };
}

export function listMovieReviews(
  movieId: number,
  viewerId: string | undefined,
  query: CursorQuery & { sort: ReviewSort },
) {
  return listReviews({ movieId }, viewerId, query);
}

export function listRecentReviews(viewerId: string | undefined, query: CursorQuery) {
  return listReviews({}, viewerId, query);
}

export async function listUserReviews(
  username: string,
  viewerId: string | undefined,
  query: CursorQuery,
) {
  return listReviews({ userId: await findUserIdOrThrow(username) }, viewerId, query);
}

async function getReview(id: string, viewerId: string | undefined): Promise<Review> {
  const row = await prisma.review.findUnique({ where: { id }, include: reviewInclude(viewerId) });
  if (!row) throw createError(404, "Review not found");
  const [review] = await toReviews(prisma, [row]);
  return review!;
}

export async function getMyReview(userId: string, movieId: number): Promise<Review | null> {
  const row = await prisma.review.findUnique({
    where: { userId_movieId: { userId, movieId } },
    include: reviewInclude(userId),
  });
  if (!row) return null;
  const [review] = await toReviews(prisma, [row]);
  return review!;
}

// ─────────────────────────────── Writes ───────────────────────────────

export async function createReview(
  userId: string,
  movieId: number,
  input: { body: string; hasSpoilers: boolean },
): Promise<Review> {
  await ensureMovie(movieId);
  const id = await prisma.$transaction(async (tx) => {
    await lockMovie(tx, movieId);
    const existing = await tx.review.findUnique({
      where: { userId_movieId: { userId, movieId } },
      select: { id: true },
    });
    if (existing) {
      throw createError(409, "You've already reviewed this movie — edit your review instead", {
        code: "REVIEW_EXISTS",
        details: { reviewId: existing.id },
      });
    }
    const review = await tx.review.create({ data: { userId, movieId, ...input } });
    await refreshMovieStats(tx, movieId);
    return review.id;
  });
  return getReview(id, userId);
}

async function findOwnReview(userId: string, reviewId: string) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { userId: true, movieId: true },
  });
  if (!review) throw createError(404, "Review not found");
  if (review.userId !== userId) throw createError(403, "You can only change your own reviews");
  return review;
}

export async function updateReview(
  userId: string,
  reviewId: string,
  input: { body?: string | undefined; hasSpoilers?: boolean | undefined },
): Promise<Review> {
  await findOwnReview(userId, reviewId);
  await prisma.review.update({ where: { id: reviewId }, data: input });
  return getReview(reviewId, userId);
}

export async function deleteReview(userId: string, reviewId: string) {
  const { movieId } = await findOwnReview(userId, reviewId);
  await prisma.$transaction(async (tx) => {
    await lockMovie(tx, movieId);
    await tx.review.delete({ where: { id: reviewId } });
    await refreshMovieStats(tx, movieId);
  });
}

// ─────────────────────────────── Likes ───────────────────────────────

/** Idempotent like/unlike that keeps likeCount in step with the likes table. */
export async function setLiked(userId: string, reviewId: string, liked: boolean) {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { userId: true },
  });
  if (!review) throw createError(404, "Review not found");
  if (liked && review.userId === userId) {
    throw createError(400, "You can't like your own review");
  }

  return prisma.$transaction(async (tx) => {
    const { count } = liked
      ? await tx.reviewLike.createMany({ data: [{ userId, reviewId }], skipDuplicates: true })
      : await tx.reviewLike.deleteMany({ where: { userId, reviewId } });
    if (count === 0) {
      const current = await tx.review.findUniqueOrThrow({
        where: { id: reviewId },
        select: { likeCount: true },
      });
      return { liked, likeCount: current.likeCount };
    }
    // Raw SQL on purpose: a Prisma update would bump the @updatedAt timestamp,
    // and a like is not an edit (the UI shows "edited" from updatedAt).
    const [updated] = await tx.$queryRaw<{ likeCount: number }[]>`
      UPDATE "reviews" SET "likeCount" = "likeCount" + ${liked ? 1 : -1}
      WHERE "id" = ${reviewId}::uuid
      RETURNING "likeCount"`;
    return { liked, likeCount: updated?.likeCount ?? 0 };
  });
}
