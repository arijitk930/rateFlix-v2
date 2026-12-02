import {
  type AuthResponse,
  type RegisterResponse,
  ChangePasswordSchema,
  ForgotPasswordSchema,
  LoginSchema,
  RegisterSchema,
  ResetPasswordSchema,
  TokenSchema,
  UsernameAvailabilityQuerySchema,
} from "@rateflix/shared";
import type { Request, RequestHandler, Response } from "express";
import createError from "http-errors";
import { authOf } from "../../middleware/auth";
import { parse } from "../../lib/validation";
import {
  clearAuthCookies,
  type IssuedSession,
  readRefreshToken,
  setAuthCookies,
} from "./auth.cookies";
import * as auth from "./auth.service";

const meta = (req: Request): auth.SessionMeta => ({ userAgent: req.get("user-agent") });

function sendSession(
  res: Response,
  status: number,
  { user, session }: { user: Parameters<typeof auth.toMeUser>[0]; session: IssuedSession },
  extra: object = {},
) {
  setAuthCookies(res, session);
  res.set("Cache-Control", "no-store");
  const body: AuthResponse = { user: auth.toMeUser(user) };
  res.status(status).json({ ...body, ...extra });
}

export const register: RequestHandler = async (req, res) => {
  const input = parse(RegisterSchema, req.body);
  const { emailSent, ...result } = await auth.register(input, meta(req));
  const extra: Pick<RegisterResponse, "emailSent"> = { emailSent };
  sendSession(res, 201, result, extra);
};

export const login: RequestHandler = async (req, res) => {
  const { email, password } = parse(LoginSchema, req.body);
  sendSession(res, 200, await auth.login(email, password, meta(req)));
};

export const refresh: RequestHandler = async (req, res) => {
  const token = readRefreshToken(req);
  if (!token) throw createError(401, "Session expired", { code: "SESSION_EXPIRED" });
  try {
    sendSession(res, 200, await auth.refreshSession(token, meta(req)));
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }
};

export const logout: RequestHandler = async (req, res) => {
  await auth.logout(readRefreshToken(req));
  clearAuthCookies(res);
  res.status(204).end();
};

export const logoutAll: RequestHandler = async (req, res) => {
  await auth.revokeAllSessions(authOf(req).userId);
  clearAuthCookies(res);
  res.status(204).end();
};

export const me: RequestHandler = async (req, res) => {
  const user = await auth.getMe(authOf(req).userId);
  res.set("Cache-Control", "no-store");
  const body: AuthResponse = { user: auth.toMeUser(user) };
  res.json(body);
};

export const usernameAvailable: RequestHandler = async (req, res) => {
  const { username } = parse(UsernameAvailabilityQuerySchema, req.query);
  res.json({ username, available: await auth.isUsernameAvailable(username) });
};

export const verifyEmail: RequestHandler = async (req, res) => {
  const { token } = parse(TokenSchema, req.body);
  const user = await auth.verifyEmail(token);
  const body: AuthResponse = { user: auth.toMeUser(user) };
  res.json(body);
};

export const resendVerification: RequestHandler = async (req, res) => {
  const user = await auth.getMe(authOf(req).userId);
  if (user.emailVerifiedAt) throw createError(409, "Email is already verified");
  await auth.sendVerificationEmail(user);
  res.status(202).json({ status: "sent" });
};

export const forgotPassword: RequestHandler = async (req, res) => {
  const { email } = parse(ForgotPasswordSchema, req.body);
  await auth.requestPasswordReset(email);
  // Same response whether or not the account exists.
  res.status(202).json({ status: "If that account exists, we sent a reset link" });
};

export const resetPassword: RequestHandler = async (req, res) => {
  const { token, password } = parse(ResetPasswordSchema, req.body);
  await auth.resetPassword(token, password);
  clearAuthCookies(res);
  res.status(204).end();
};

export const changePassword: RequestHandler = async (req, res) => {
  const { currentPassword, newPassword } = parse(ChangePasswordSchema, req.body);
  sendSession(
    res,
    200,
    await auth.changePassword(authOf(req).userId, currentPassword, newPassword, meta(req)),
  );
};
