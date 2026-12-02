import { randomUUID } from "node:crypto";
import type { MeUser } from "@rateflix/shared";
import createError from "http-errors";
import { env } from "../../config/env";
import { EmailTokenType, type User } from "../../generated/prisma/client";
import { resetPasswordMessage, sendEmail, verifyEmailMessage } from "../../lib/email";
import { hashPassword, verifyPassword } from "../../lib/password";
import { prisma } from "../../lib/prisma";
import { generateOpaqueToken, hashToken, signAccessToken } from "../../lib/tokens";
import type { IssuedSession } from "./auth.cookies";

const DAY_MS = 86_400_000;
const VERIFY_TOKEN_TTL_MS = DAY_MS;
const RESET_TOKEN_TTL_MS = 60 * 60_000;
/**
 * Two tabs refreshing at the same moment both present the same token. The
 * second one is a benign race, not theft, if it arrives within this window.
 */
export const ROTATION_GRACE_MS = 10_000;

export interface SessionMeta {
  userAgent?: string | undefined;
}

export function toMeUser(user: User): MeUser {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerifiedAt !== null,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    createdAt: user.createdAt.toISOString(),
  };
}

// ───────────────────────────── Sessions ─────────────────────────────

async function issueSession(
  user: Pick<User, "id" | "username">,
  meta: SessionMeta,
  family: string = randomUUID(),
): Promise<IssuedSession> {
  const refreshToken = generateOpaqueToken();
  const refreshExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * DAY_MS);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      family,
      expiresAt: refreshExpiresAt,
      userAgent: meta.userAgent?.slice(0, 255),
    },
  });
  return {
    accessToken: signAccessToken({ userId: user.id, username: user.username }),
    refreshToken,
    refreshExpiresAt,
  };
}

const sessionExpired = () => createError(401, "Session expired", { code: "SESSION_EXPIRED" });

/**
 * Exchange a refresh token for a new access + refresh token pair.
 *
 * - Each refresh token works once; using it marks it rotated.
 * - Re-using a rotated token after the grace window means it was probably
 *   stolen, so the whole family (every session from that login) is revoked.
 */
export async function refreshSession(
  rawToken: string,
  meta: SessionMeta,
): Promise<{ session: IssuedSession; user: User }> {
  const now = new Date();
  const token = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: true },
  });

  if (!token || token.revokedAt || token.expiresAt <= now) throw sessionExpired();

  if (token.rotatedAt) {
    const withinGrace = now.getTime() - token.rotatedAt.getTime() < ROTATION_GRACE_MS;
    if (!withinGrace) {
      await revokeFamily(token.family);
      throw createError(401, "Session revoked", { code: "SESSION_REVOKED" });
    }
  } else {
    // Atomic claim: if another request rotated it first, count is 0 and we
    // fall into the same grace-period path as above.
    await prisma.refreshToken.updateMany({
      where: { id: token.id, rotatedAt: null },
      data: { rotatedAt: now },
    });
  }

  const session = await issueSession(token.user, meta, token.family);
  return { session, user: token.user };
}

async function revokeFamily(family: string) {
  await prisma.refreshToken.updateMany({
    where: { family, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllSessions(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Logout: revoke this device's session family. Unknown tokens are ignored. */
export async function logout(rawToken: string | undefined) {
  if (!rawToken) return;
  const token = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    select: { family: true },
  });
  if (token) await revokeFamily(token.family);
}

// ───────────────────────── Registration & login ─────────────────────────

export interface RegisterData {
  email: string;
  username: string;
  displayName: string;
  password: string;
}

export async function register(data: RegisterData, meta: SessionMeta) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: data.email }, { username: data.username }] },
    select: { email: true, username: true },
  });
  if (existing) {
    const field = existing.email === data.email ? "email" : "username";
    throw createError(
      409,
      field === "email" ? "An account with this email already exists" : "That username is taken",
      { code: "ALREADY_EXISTS", details: { field } },
    );
  }

  const user = await prisma.user.create({
    data: {
      email: data.email,
      username: data.username,
      displayName: data.displayName,
      passwordHash: await hashPassword(data.password),
    },
  });

  // Signing up never depends on email: nothing in the app requires a confirmed address.
  // Tell the client whether the email actually went out, so it can say so honestly.
  const emailSent = await sendVerificationEmail(user).then(
    () => true,
    () => false,
  );

  return { user, session: await issueSession(user, meta), emailSent };
}

export async function login(email: string, password: string, meta: SessionMeta) {
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid) {
    // Same message either way, so the form can't be used to discover accounts.
    throw createError(401, "Incorrect email or password", { code: "INVALID_CREDENTIALS" });
  }
  return { user, session: await issueSession(user, meta) };
}

export async function getMe(userId: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw createError(401, "Sign in to continue");
  return user;
}

export async function isUsernameAvailable(username: string) {
  const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  return user === null;
}

// ─────────────────────────── Email tokens ───────────────────────────

/** Create a single-use email token, invalidating older unused ones of the same type. */
async function createEmailToken(userId: string, type: EmailTokenType, ttlMs: number) {
  const token = generateOpaqueToken();
  await prisma.$transaction([
    prisma.emailToken.updateMany({
      where: { userId, type, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.emailToken.create({
      data: {
        userId,
        type,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + ttlMs),
      },
    }),
  ]);
  return token;
}

/** Atomically consume a token; throws 400 if missing, used or expired. */
async function consumeEmailToken(rawToken: string, type: EmailTokenType) {
  const now = new Date();
  const tokenHash = hashToken(rawToken);
  const { count } = await prisma.emailToken.updateMany({
    where: { tokenHash, type, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (count === 0) {
    throw createError(400, "This link is invalid or has expired", { code: "INVALID_TOKEN" });
  }
  const token = await prisma.emailToken.findUniqueOrThrow({
    where: { tokenHash },
    select: { userId: true },
  });
  return token.userId;
}

function appLink(path: string, token: string) {
  const url = new URL(path, env.APP_URL);
  url.searchParams.set("token", token);
  return url.toString();
}

/**
 * Send an email, turning any provider failure into a logged, user-safe error.
 * (With Resend's sandbox sender, for example, only the account owner's address
 * is accepted; every other address is rejected.)
 */
async function deliver(message: Parameters<typeof sendEmail>[0]) {
  try {
    await sendEmail(message);
  } catch (err) {
    console.error("Email could not be sent", err);
    throw createError(503, "We couldn't send the email right now. Try again later.", {
      code: "EMAIL_UNAVAILABLE",
    });
  }
}

export async function sendVerificationEmail(user: User) {
  if (user.emailVerifiedAt) return;
  const token = await createEmailToken(user.id, EmailTokenType.VERIFY_EMAIL, VERIFY_TOKEN_TTL_MS);
  await deliver(verifyEmailMessage(user.email, user.displayName, appLink("/verify-email", token)));
}

export async function verifyEmail(rawToken: string): Promise<User> {
  const userId = await consumeEmailToken(rawToken, EmailTokenType.VERIFY_EMAIL);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.emailVerifiedAt) return user;
  return prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
}

/**
 * Always succeeds from the caller's point of view (no account enumeration). That
 * includes a failed send: reporting it would reveal that the account exists, so
 * it is only logged.
 */
export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  const token = await createEmailToken(user.id, EmailTokenType.RESET_PASSWORD, RESET_TOKEN_TTL_MS);
  await deliver(
    resetPasswordMessage(user.email, user.displayName, appLink("/reset-password", token)),
  ).catch(() => undefined);
}

/** Set a new password and sign out every device. */
export async function resetPassword(rawToken: string, password: string) {
  const userId = await consumeEmailToken(rawToken, EmailTokenType.RESET_PASSWORD);
  const [passwordHash, user] = await Promise.all([
    hashPassword(password),
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { emailVerifiedAt: true } }),
  ]);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      // Following the emailed link proves they own the inbox.
      data: { passwordHash, emailVerifiedAt: user.emailVerifiedAt ?? new Date() },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

/** Change password: signs out every other device and returns a fresh session for this one. */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  meta: SessionMeta,
) {
  const user = await getMe(userId);
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw createError(400, "Current password is incorrect", {
      code: "INVALID_CREDENTIALS",
      details: { field: "currentPassword" },
    });
  }
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword) },
  });
  await revokeAllSessions(userId);
  return { user, session: await issueSession(user, meta) };
}
