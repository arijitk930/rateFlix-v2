import { CursorQuerySchema, UsernameParamSchema } from "@rateflix/shared";
import { Router } from "express";
import { authOf, requireAuth } from "../../middleware/auth";
import { parse } from "../../lib/validation";
import { getFeed } from "../feed/feed.service";
import * as follows from "./follows.service";

export const followsRouter = Router();

followsRouter.post("/users/:username/follow", requireAuth, async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  res.json(await follows.follow(authOf(req).userId, username));
});

followsRouter.delete("/users/:username/follow", requireAuth, async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  res.json(await follows.unfollow(authOf(req).userId, username));
});

followsRouter.get("/users/:username/followers", async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  res.json(await follows.listFollowers(username, parse(CursorQuerySchema, req.query)));
});

followsRouter.get("/users/:username/following", async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  res.json(await follows.listFollowing(username, parse(CursorQuerySchema, req.query)));
});

followsRouter.get("/feed", requireAuth, async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json(await getFeed(authOf(req).userId, parse(CursorQuerySchema, req.query)));
});
