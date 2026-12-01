import type { RequestHandler } from "express";
import createError from "http-errors";
import { allowedOrigins } from "../config/env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF defence in depth (on top of SameSite=Lax cookies): browsers always send
 * an Origin header on cross-origin state-changing requests, so reject any
 * that don't come from our web app. Requests without an Origin (curl, server
 * to server, same-origin navigations in some browsers) are allowed through.
 */
export const originCheck: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.get("origin");
  if (origin && !allowedOrigins.has(origin)) {
    return next(createError(403, "Cross-origin request blocked"));
  }
  next();
};
