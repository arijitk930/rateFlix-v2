import type { PublicProfile, UserStats } from "@rateflix/shared";
import createError from "http-errors";
import type { User } from "../../generated/prisma/client";
import { deleteImage, isCloudinaryConfigured, uploadAvatar } from "../../lib/cloudinary";
import { prisma } from "../../lib/prisma";
import { findUserIdOrThrow } from "../library/lookup";
import { NOBODY } from "../library/mappers";

export async function getPublicProfile(
  username: string,
  viewerId: string | undefined,
): Promise<PublicProfile> {
  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      bio: true,
      createdAt: true,
      _count: { select: { ratings: true, reviews: true, followers: true, following: true } },
      // 0 or 1 rows: does the viewer follow this user?
      followers: { where: { followerId: viewerId ?? NOBODY }, select: { followerId: true } },
    },
  });
  if (!user) throw createError(404, "User not found");

  const isMe = viewerId === user.id;
  return {
    isMe,
    isFollowing: !isMe && user.followers.length > 0,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    joinedAt: user.createdAt.toISOString(),
    stats: user._count,
  };
}

/** Data behind the profile charts. */
export async function getUserStats(username: string): Promise<UserStats> {
  const userId = await findUserIdOrThrow(username);

  const [byScore, genres, months] = await Promise.all([
    prisma.rating.groupBy({ by: ["score"], where: { userId }, _count: { _all: true } }),
    prisma.$queryRaw<{ id: number; name: string; count: number }[]>`
      SELECT (g->>'id')::int AS id, g->>'name' AS name, count(*)::int AS count
      FROM "ratings" r
      JOIN "movies" m ON m."tmdbId" = r."movieId"
      CROSS JOIN LATERAL jsonb_array_elements(m."genres") AS g
      WHERE r."userId" = ${userId}::uuid
      GROUP BY 1, 2
      ORDER BY count DESC, name
      LIMIT 8`,
    prisma.$queryRaw<{ month: string; count: number }[]>`
      SELECT to_char(date_trunc('month', coalesce("watchedOn"::timestamp, "createdAt")), 'YYYY-MM') AS month,
             count(*)::int AS count
      FROM "ratings"
      WHERE "userId" = ${userId}::uuid
        AND coalesce("watchedOn"::timestamp, "createdAt") >= date_trunc('month', now()) - interval '11 months'
      GROUP BY 1`,
  ]);

  const countByScore = new Map(byScore.map((row) => [row.score, row._count._all]));
  const distribution = Array.from({ length: 10 }, (_, i) => ({
    score: i + 1,
    count: countByScore.get(i + 1) ?? 0,
  }));
  const total = distribution.reduce((sum, d) => sum + d.count, 0);
  const weighted = distribution.reduce((sum, d) => sum + d.score * d.count, 0);

  // Fill in empty months so the chart always shows a full year.
  const countByMonth = new Map(months.map((m) => [m.month, m.count]));
  const now = new Date();
  const perMonth = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
    const month = d.toISOString().slice(0, 7);
    return { month, count: countByMonth.get(month) ?? 0 };
  });

  return {
    distribution,
    topGenres: genres,
    perMonth,
    averageScore: total ? Math.round((weighted / total) * 10) / 10 : null,
  };
}

export interface ProfileUpdate {
  username?: string | undefined;
  displayName?: string | undefined;
  bio?: string | null | undefined;
}

export async function updateProfile(userId: string, data: ProfileUpdate): Promise<User> {
  if (data.username) {
    const taken = await prisma.user.findFirst({
      where: { username: data.username, NOT: { id: userId } },
      select: { id: true },
    });
    if (taken) {
      throw createError(409, "That username is taken", {
        code: "ALREADY_EXISTS",
        details: { field: "username" },
      });
    }
  }
  return prisma.user.update({ where: { id: userId }, data });
}

function deleteImageQuietly(publicId: string | null) {
  if (!publicId) return;
  // Orphaned images cost a little storage; never fail the request over them.
  deleteImage(publicId).catch((err) => console.error("Failed to delete old avatar", err));
}

export async function setAvatar(userId: string, file: Buffer): Promise<User> {
  if (!isCloudinaryConfigured) {
    throw createError(503, "Avatar uploads are not configured", { code: "UPLOADS_DISABLED" });
  }
  const previous = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { avatarPublicId: true },
  });

  let uploaded;
  try {
    uploaded = await uploadAvatar(file, userId);
  } catch (err) {
    console.error("Avatar upload failed", err);
    throw createError(422, "That image couldn't be processed. Try a JPG, PNG or WebP.", {
      code: "INVALID_IMAGE",
    });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: uploaded.url, avatarPublicId: uploaded.publicId },
  });
  deleteImageQuietly(previous.avatarPublicId);
  return user;
}

export async function removeAvatar(userId: string): Promise<User> {
  const previous = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { avatarPublicId: true },
  });
  const user = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: null, avatarPublicId: null },
  });
  deleteImageQuietly(previous.avatarPublicId);
  return user;
}
