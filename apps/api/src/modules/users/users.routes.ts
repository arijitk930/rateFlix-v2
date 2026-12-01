import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth";
import { createRateLimiter } from "../../middleware/rate-limit";
import { avatarUpload } from "../../middleware/upload";
import * as controller from "./users.controller";

const uploadLimiter = createRateLimiter({ windowMs: 60 * 60_000, limit: 20 });

/** Public profiles: /users/:username */
export const usersRouter = Router();
usersRouter.get("/:username", optionalAuth, controller.getProfile);
usersRouter.get("/:username/stats", controller.getStats);

/** The signed-in user's own account: /me */
export const meRouter = Router();
meRouter.use(requireAuth);
meRouter.patch("/", controller.updateMe);
meRouter.post("/avatar", uploadLimiter, avatarUpload, controller.uploadAvatar);
meRouter.delete("/avatar", controller.deleteAvatar);
