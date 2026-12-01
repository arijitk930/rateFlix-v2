import type { PublicProfile } from "@rateflix/shared";
import createError from "http-errors";
import type { User } from "../../generated/prisma/client";
import { deleteImage, isCloudinaryConfigured, uploadAvatar } from "../../lib/cloudinary";
import { prisma } from "../../lib/prisma";

export async function getPublicProfile(username: string): Promise<PublicProfile> {
  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      username: true,
      displayName: true,
      avatarUrl: true,
      bio: true,
      createdAt: true,
      _count: { select: { ratings: true, reviews: true, followers: true, following: true } },
    },
  });
  if (!user) throw createError(404, "User not found");

  return {
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    joinedAt: user.createdAt.toISOString(),
    stats: user._count,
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
