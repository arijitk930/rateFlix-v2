import {
  CursorQuerySchema,
  ImportLocalSchema,
  MovieIdParamSchema,
  MovieIdsQuerySchema,
} from "@rateflix/shared";
import { Router } from "express";
import { authOf, requireAuth } from "../../middleware/auth";
import { createRateLimiter } from "../../middleware/rate-limit";
import { parse } from "../../lib/validation";
import { getRecommendations } from "../recommendations/recommendations.service";
import * as watchlist from "../watchlist/watchlist.service";
import * as me from "./me.service";

const importLimiter = createRateLimiter({ windowMs: 60 * 60_000, limit: 3 });

/** Personal, signed-in-only data. Never cached by shared caches. */
export const meLibraryRouter = Router();
meLibraryRouter.use("/me", requireAuth, (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

meLibraryRouter.get("/me/movies", async (req, res) => {
  const { ids } = parse(MovieIdsQuerySchema, req.query);
  res.json(await me.getMyBadges(authOf(req).userId, ids));
});

meLibraryRouter.get("/me/movies/:id", async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  res.json(await me.getMyMovieState(authOf(req).userId, id));
});

meLibraryRouter.get("/me/watchlist", async (req, res) => {
  res.json(await watchlist.listWatchlist(authOf(req).userId, parse(CursorQuerySchema, req.query)));
});

meLibraryRouter.put("/me/watchlist/:id", async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  res.json(await watchlist.addToWatchlist(authOf(req).userId, id));
});

meLibraryRouter.delete("/me/watchlist/:id", async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  res.json(await watchlist.removeFromWatchlist(authOf(req).userId, id));
});

meLibraryRouter.get("/me/recommendations", async (req, res) => {
  res.json(await getRecommendations(authOf(req).userId));
});

meLibraryRouter.post("/me/import-local", importLimiter, async (req, res) => {
  const input = parse(ImportLocalSchema, req.body);
  res.json(await me.importLocal(authOf(req).userId, input));
});
