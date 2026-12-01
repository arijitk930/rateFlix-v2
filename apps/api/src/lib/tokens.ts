import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

const ISSUER = "rateflix-api";
const AUDIENCE = "rateflix-web";

export interface AccessTokenClaims {
  userId: string;
  username: string;
}

/** Short-lived, stateless JWT that authenticates API requests. */
export function signAccessToken({ userId, username }: AccessTokenClaims): string {
  return jwt.sign({ username }, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    subject: userId,
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  });
}

/** Throws jwt.TokenExpiredError / jwt.JsonWebTokenError on failure. */
export function verifyAccessToken(token: string): AccessTokenClaims {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ["HS256"],
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  if (typeof payload === "string" || !payload.sub || typeof payload.username !== "string") {
    throw new jwt.JsonWebTokenError("Malformed token");
  }
  return { userId: payload.sub, username: payload.username };
}

/** Random, URL-safe token for refresh sessions and email links. */
export function generateOpaqueToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Only hashes are stored, so a database leak doesn't hand out live sessions.
 * SHA-256 (not bcrypt) is fine here: the input is 256 bits of randomness.
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
