import {
  CursorQuerySchema,
  MovieIdParamSchema,
  RateMovieSchema,
  UsernameParamSchema,
} from "@rateflix/shared";
import { Router } from "express";
import { authOf, requireAuth } from "../../middleware/auth";
import { parse } from "../../lib/validation";
import * as ratings from "./ratings.service";

export const ratingsRouter = Router();

ratingsRouter.put("/movies/:id/rating", requireAuth, async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  const input = parse(RateMovieSchema, req.body);
  res.json(await ratings.rateMovie(authOf(req).userId, id, input));
});

ratingsRouter.delete("/movies/:id/rating", requireAuth, async (req, res) => {
  const { id } = parse(MovieIdParamSchema, req.params);
  res.json(await ratings.removeRating(authOf(req).userId, id));
});

ratingsRouter.get("/users/:username/ratings", async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  res.json(await ratings.listUserRatings(username, parse(CursorQuerySchema, req.query)));
});
