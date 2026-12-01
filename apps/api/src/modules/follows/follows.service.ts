import type { CursorPage, CursorQuery, FollowUser } from "@rateflix/shared";
import createError from "http-errors";
import { decodeCursor, paginate, TimeCursorSchema } from "../../lib/cursor";
import { prisma } from "../../lib/prisma";
import { toUserSummary, userSummarySelect } from "../library/mappers";
import { findUserIdOrThrow } from "../library/lookup";

/** Idempotent follow. */
export async function follow(followerId: string, username: string) {
  const followingId = await findUserIdOrThrow(username);
  if (followingId === followerId) throw createError(400, "You can't follow yourself");
  await prisma.follow.createMany({ data: [{ followerId, followingId }], skipDuplicates: true });
  return { following: true };
}

export async function unfollow(followerId: string, username: string) {
  const followingId = await findUserIdOrThrow(username);
  await prisma.follow.deleteMany({ where: { followerId, followingId } });
  return { following: false };
}

export async function isFollowing(followerId: string | undefined, followingId: string) {
  if (!followerId || followerId === followingId) return false;
  const row = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId, followingId } },
    select: { followerId: true },
  });
  return row !== null;
}

const userSelect = { select: { ...userSummarySelect, id: true } } as const;

/** People who follow `username`, most recent first. Tiebreaker: follower id. */
export async function listFollowers(
  username: string,
  { cursor, limit }: CursorQuery,
): Promise<CursorPage<FollowUser>> {
  const userId = await findUserIdOrThrow(username);
  const after = decodeCursor(TimeCursorSchema, cursor);
  const rows = await prisma.follow.findMany({
    where: {
      followingId: userId,
      ...(after && {
        OR: [
          { createdAt: { lt: new Date(after.t) } },
          { createdAt: new Date(after.t), followerId: { lt: after.id } },
        ],
      }),
    },
    include: { follower: userSelect },
    orderBy: [{ createdAt: "desc" }, { followerId: "desc" }],
    take: limit + 1,
  });
  const page = paginate(rows, limit, (r) => ({ t: r.createdAt.toISOString(), id: r.followerId }));
  return {
    items: page.items.map((r) => ({
      ...toUserSummary(r.follower),
      followedAt: r.createdAt.toISOString(),
    })),
    nextCursor: page.nextCursor,
  };
}

/** People `username` follows, most recent first. Tiebreaker: followed user's id. */
export async function listFollowing(
  username: string,
  { cursor, limit }: CursorQuery,
): Promise<CursorPage<FollowUser>> {
  const userId = await findUserIdOrThrow(username);
  const after = decodeCursor(TimeCursorSchema, cursor);
  const rows = await prisma.follow.findMany({
    where: {
      followerId: userId,
      ...(after && {
        OR: [
          { createdAt: { lt: new Date(after.t) } },
          { createdAt: new Date(after.t), followingId: { lt: after.id } },
        ],
      }),
    },
    include: { following: userSelect },
    orderBy: [{ createdAt: "desc" }, { followingId: "desc" }],
    take: limit + 1,
  });
  const page = paginate(rows, limit, (r) => ({ t: r.createdAt.toISOString(), id: r.followingId }));
  return {
    items: page.items.map((r) => ({
      ...toUserSummary(r.following),
      followedAt: r.createdAt.toISOString(),
    })),
    nextCursor: page.nextCursor,
  };
}
