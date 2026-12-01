import type { Request, RequestHandler } from "express";
import createError from "http-errors";
import jwt from "jsonwebtoken";
import { type AccessTokenClaims, verifyAccessToken } from "../lib/tokens";
import { readAccessToken } from "../modules/auth/auth.cookies";

/**
 * Requires a valid access token (cookie or Bearer header).
 * An expired token gets code TOKEN_EXPIRED so the client knows to call
 * /auth/refresh and retry, rather than sending the user to the login page.
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = readAccessToken(req);
  if (!token) return next(createError(401, "Sign in to continue"));
  try {
    req.auth = verifyAccessToken(token);
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(createError(401, "Session expired", { code: "TOKEN_EXPIRED" }));
    }
    next(createError(401, "Sign in to continue"));
  }
};

/** Attaches req.auth when a valid token is present; never rejects. */
export const optionalAuth: RequestHandler = (req, _res, next) => {
  const token = readAccessToken(req);
  if (token) {
    try {
      req.auth = verifyAccessToken(token);
    } catch {
      // Treat invalid/expired tokens as anonymous on public routes.
    }
  }
  next();
};

/** For handlers behind requireAuth: returns the claims or throws 401. */
export function authOf(req: Request): AccessTokenClaims {
  if (!req.auth) throw createError(401, "Sign in to continue");
  return req.auth;
}
