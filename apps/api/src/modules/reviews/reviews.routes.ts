import {
  CreateReviewSchema,
  CursorQuerySchema,
  MovieIdParamSchema,
  ReviewIdParamSchema,
  ReviewListQuerySchema,
  UpdateReviewSchema,
  UsernameParamSchema,
} from "@rateflix/shared";
import { Router } from "express";
import { authOf, optionalAuth, requireAuth } from "../../middleware/auth";
import { createRateLimiter } from "../../middleware/rate-limit";
import { parse } from "../../lib/validation";
import * as reviews from "./reviews.service";

const writeLimiter = createRateLimiter({ windowMs: 60 * 60_000, limit: 60 });

export const reviewsRouter = Router();

reviewsRouter.get("/movies/:id/reviews", optionalAuth, async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  const query = parse(ReviewListQuerySchema, req.query);
  res.json(await reviews.listMovieReviews(id, req.auth?.userId, query));
});

reviewsRouter.post("/movies/:id/reviews", requireAuth, writeLimiter, async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  const input = parse(CreateReviewSchema, req.body);
  res.status(201).json(await reviews.createReview(authOf(req).userId, id, input));
});

reviewsRouter.get("/reviews/recent", optionalAuth, async (req, res) => {
  res.json(await reviews.listRecentReviews(req.auth?.userId, parse(CursorQuerySchema, req.query)));
});

reviewsRouter.patch("/reviews/:id", requireAuth, writeLimiter, async (req, res) => {
  const { id } = parse(ReviewIdParamSchema, req.params);
  const input = parse(UpdateReviewSchema, req.body);
  res.json(await reviews.updateReview(authOf(req).userId, id, input));
});

reviewsRouter.delete("/reviews/:id", requireAuth, async (req, res) => {
  const { id } = parse(ReviewIdParamSchema, req.params);
  await reviews.deleteReview(authOf(req).userId, id);
  res.status(204).end();
});

reviewsRouter.post("/reviews/:id/like", requireAuth, async (req, res) => {
  const { id } = parse(ReviewIdParamSchema, req.params);
  res.json(await reviews.setLiked(authOf(req).userId, id, true));
});

reviewsRouter.delete("/reviews/:id/like", requireAuth, async (req, res) => {
  const { id } = parse(ReviewIdParamSchema, req.params);
  res.json(await reviews.setLiked(authOf(req).userId, id, false));
});

reviewsRouter.get("/users/:username/reviews", optionalAuth, async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  const query = parse(CursorQuerySchema, req.query);
  res.json(await reviews.listUserReviews(username, req.auth?.userId, query));
});
