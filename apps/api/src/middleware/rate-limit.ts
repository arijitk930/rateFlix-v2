import rateLimit from "express-rate-limit";
import createError from "http-errors";
import { isTest } from "../config/env";

/** Factory so individual routers (auth, writes, AI) can use stricter limits. */
export function createRateLimiter({ windowMs, limit }: { windowMs: number; limit: number }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => isTest,
    handler: (_req, _res, next) => {
      next(createError(429, "Too many requests, please slow down"));
    },
  });
}

export const apiLimiter = createRateLimiter({ windowMs: 60_000, limit: 300 });
