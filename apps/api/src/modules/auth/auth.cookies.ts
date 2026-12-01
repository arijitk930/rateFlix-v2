import type { CookieOptions, Request, Response } from "express";
import { env, isProd } from "../../config/env";

export const ACCESS_COOKIE = "rf_at";
export const REFRESH_COOKIE = "rf_rt";

/**
 * Both cookies are httpOnly (JavaScript can't read them) and SameSite=Lax (not
 * sent on cross-site POSTs). Path "/" so the Next.js server can see the refresh
 * cookie on page requests and refresh sessions before rendering.
 */
const base: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/",
};

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export function setAuthCookies(res: Response, session: IssuedSession) {
  res.cookie(ACCESS_COOKIE, session.accessToken, {
    ...base,
    maxAge: env.ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  res.cookie(REFRESH_COOKIE, session.refreshToken, {
    ...base,
    expires: session.refreshExpiresAt,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, base);
  res.clearCookie(REFRESH_COOKIE, base);
}

export function readAccessToken(req: Request): string | undefined {
  const header = req.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7).trim() || undefined;
  const cookie: unknown = req.cookies?.[ACCESS_COOKIE];
  return typeof cookie === "string" && cookie ? cookie : undefined;
}

export function readRefreshToken(req: Request): string | undefined {
  const cookie: unknown = req.cookies?.[REFRESH_COOKIE];
  return typeof cookie === "string" && cookie ? cookie : undefined;
}
