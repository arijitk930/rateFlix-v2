import { type AuthResponse, UpdateProfileSchema, UsernameParamSchema } from "@rateflix/shared";
import type { RequestHandler } from "express";
import createError from "http-errors";
import { authOf } from "../../middleware/auth";
import { parse } from "../../lib/validation";
import { toMeUser } from "../auth/auth.service";
import * as users from "./users.service";

export const getProfile: RequestHandler = async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  const viewerId = req.auth?.userId;
  // isFollowing/isMe depend on the viewer, so only anonymous responses are shareable.
  res.set("Cache-Control", viewerId ? "private, no-store" : "public, max-age=30");
  res.json(await users.getPublicProfile(username, viewerId));
};

export const getStats: RequestHandler = async (req, res) => {
  const { username } = parse(UsernameParamSchema, req.params);
  res.set("Cache-Control", "public, max-age=60");
  res.json(await users.getUserStats(username));
};

export const updateMe: RequestHandler = async (req, res) => {
  const data = parse(UpdateProfileSchema, req.body);
  const user = await users.updateProfile(authOf(req).userId, data);
  const body: AuthResponse = { user: toMeUser(user) };
  res.json(body);
};

export const uploadAvatar: RequestHandler = async (req, res) => {
  if (!req.file) throw createError(400, 'Attach an image in the "avatar" field');
  const user = await users.setAvatar(authOf(req).userId, req.file.buffer);
  const body: AuthResponse = { user: toMeUser(user) };
  res.json(body);
};

export const deleteAvatar: RequestHandler = async (req, res) => {
  const user = await users.removeAvatar(authOf(req).userId);
  const body: AuthResponse = { user: toMeUser(user) };
  res.json(body);
};
