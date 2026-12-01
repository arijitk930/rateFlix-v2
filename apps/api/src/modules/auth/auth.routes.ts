import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { createRateLimiter } from "../../middleware/rate-limit";
import * as controller from "./auth.controller";

/** Slows down password guessing and sign-up spam. */
const credentialsLimiter = createRateLimiter({ windowMs: 15 * 60_000, limit: 20 });
/** Each of these sends an email, so keep it tight. */
const emailLimiter = createRateLimiter({ windowMs: 60 * 60_000, limit: 5 });

export const authRouter = Router();

authRouter.post("/register", credentialsLimiter, controller.register);
authRouter.post("/login", credentialsLimiter, controller.login);
authRouter.post("/refresh", controller.refresh);
authRouter.post("/logout", controller.logout);
authRouter.post("/logout-all", requireAuth, controller.logoutAll);
authRouter.get("/me", requireAuth, controller.me);
authRouter.get("/username-available", controller.usernameAvailable);

authRouter.post("/verify-email", credentialsLimiter, controller.verifyEmail);
authRouter.post("/resend-verification", requireAuth, emailLimiter, controller.resendVerification);
authRouter.post("/forgot-password", emailLimiter, controller.forgotPassword);
authRouter.post("/reset-password", credentialsLimiter, controller.resetPassword);
authRouter.post("/change-password", requireAuth, credentialsLimiter, controller.changePassword);
