import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { sendEmail } from "../src/lib/email";
import { prisma } from "../src/lib/prisma";
import { hashToken } from "../src/lib/tokens";
import { ROTATION_GRACE_MS } from "../src/modules/auth/auth.service";
import { cookiesOf, newUser, PASSWORD, registerAgent } from "./helpers/auth";
import { hasTestDb, resetDb } from "./helpers/db";

vi.mock("../src/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/email")>()),
  sendEmail: vi.fn(async () => {}),
}));

const mailer = vi.mocked(sendEmail);
const app = createApp();

/** Pull the token out of the most recent email's link. */
function lastEmailToken(): string {
  const message = mailer.mock.calls.at(-1)?.[0];
  const match = message?.text.match(/token=([\w-]+)/);
  if (!match?.[1]) throw new Error("no token in last email");
  return match[1];
}

/** Pretend the given refresh token was rotated longer ago than the grace window. */
async function ageRotation(rawRefresh: string) {
  await prisma.refreshToken.update({
    where: { tokenHash: hashToken(rawRefresh) },
    data: { rotatedAt: new Date(Date.now() - ROTATION_GRACE_MS - 1_000) },
  });
}

describe.skipIf(!hasTestDb)("auth", () => {
  beforeEach(async () => {
    await resetDb();
    mailer.mockClear();
  });
  afterAll(() => prisma.$disconnect());

  describe("register", () => {
    it("creates the account, signs in with httpOnly cookies and sends a verification email", async () => {
      const user = newUser({ email: "  Mixed.Case@Example.TEST " });
      const res = await request(app).post("/api/auth/register").send(user);

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        email: "mixed.case@example.test",
        username: user.username,
        emailVerified: false,
      });
      expect(res.body.user).not.toHaveProperty("passwordHash");

      const cookies = cookiesOf(res);
      for (const name of ["rf_at", "rf_rt"]) {
        expect(cookies[name]?.attrs).toContain("httponly");
        expect(cookies[name]?.attrs).toContain("samesite=lax");
      }
      expect(mailer).toHaveBeenCalledWith(
        expect.objectContaining({ to: "mixed.case@example.test" }),
      );
    });

    it("reports whether the confirmation email went out", async () => {
      const sent = await request(app).post("/api/auth/register").send(newUser());
      expect(sent.body.emailSent).toBe(true);
    });

    it("still signs the user up when the email can not be sent, and says so", async () => {
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
      mailer.mockRejectedValueOnce(new Error("provider rejected the address"));

      const agent = request.agent(app);
      const res = await agent.post("/api/auth/register").send(newUser());
      spy.mockRestore();

      expect(res.status).toBe(201);
      expect(res.body.emailSent).toBe(false);
      // Fully signed in and usable: nothing requires a confirmed email.
      expect((await agent.get("/api/auth/me")).body.user.emailVerified).toBe(false);
    });

    it("stores a bcrypt hash, never the password", async () => {
      const { user } = await registerAgent(request.agent(app));
      const row = await prisma.user.findUniqueOrThrow({ where: { username: user.username } });
      expect(row.passwordHash).toMatch(/^\$2[aby]\$/);
      expect(row.passwordHash).not.toContain(PASSWORD);
    });

    it("rejects duplicate emails and usernames with the conflicting field", async () => {
      const { user } = await registerAgent(request.agent(app));

      const sameEmail = await request(app)
        .post("/api/auth/register")
        .send(newUser({ email: user.email.toUpperCase() }));
      expect(sameEmail.status).toBe(409);
      expect(sameEmail.body.error.details).toEqual({ field: "email" });

      const sameUsername = await request(app)
        .post("/api/auth/register")
        .send(newUser({ username: user.username }));
      expect(sameUsername.status).toBe(409);
      expect(sameUsername.body.error.details).toEqual({ field: "username" });
    });

    it("validates input", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send(newUser({ password: "short", username: "No Spaces!" }));
      expect(res.status).toBe(400);
      const paths = res.body.error.details.map((d: { path: string }) => d.path);
      expect(paths).toEqual(expect.arrayContaining(["password", "username"]));
    });
  });

  describe("login and /me", () => {
    it("signs in with the right password and returns the user from /me", async () => {
      const { user } = await registerAgent(request.agent(app));
      const agent = request.agent(app);

      const login = await agent
        .post("/api/auth/login")
        .send({ email: user.email, password: PASSWORD });
      expect(login.status).toBe(200);

      const me = await agent.get("/api/auth/me");
      expect(me.status).toBe(200);
      expect(me.body.user.username).toBe(user.username);
      expect(me.headers["cache-control"]).toBe("no-store");
    });

    it("gives the same answer for a wrong password and an unknown email", async () => {
      const { user } = await registerAgent(request.agent(app));
      const wrong = await request(app)
        .post("/api/auth/login")
        .send({ email: user.email, password: "wrong password" });
      const unknown = await request(app)
        .post("/api/auth/login")
        .send({ email: "nobody@example.test", password: "whatever123" });

      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body).toEqual(unknown.body);
    });

    it("requires a session for /me", async () => {
      const res = await request(app).get("/api/auth/me");
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    });

    it("flags expired access tokens so the client knows to refresh", async () => {
      const expired = jwt.sign({ username: "x" }, process.env.JWT_ACCESS_SECRET!, {
        subject: "00000000-0000-7000-8000-000000000000",
        issuer: "rateflix-api",
        audience: "rateflix-web",
        expiresIn: -10,
      });
      const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${expired}`);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("TOKEN_EXPIRED");
    });

    it("rejects tokens signed with another secret", async () => {
      const forged = jwt.sign({ username: "x" }, "some-other-secret-some-other-secret!!", {
        subject: "00000000-0000-7000-8000-000000000000",
        issuer: "rateflix-api",
        audience: "rateflix-web",
      });
      const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${forged}`);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    });
  });

  describe("refresh token rotation", () => {
    it("issues a new token pair and invalidates the old refresh token", async () => {
      const agent = request.agent(app);
      const { res: registered } = await registerAgent(agent);
      const firstRefresh = cookiesOf(registered).rf_rt!.value;

      const refreshed = await agent.post("/api/auth/refresh");
      expect(refreshed.status).toBe(200);
      const secondRefresh = cookiesOf(refreshed).rf_rt!.value;
      expect(secondRefresh).not.toBe(firstRefresh);

      // The new pair works.
      expect((await agent.get("/api/auth/me")).status).toBe(200);
    });

    it("tolerates two tabs refreshing at the same moment", async () => {
      const agent = request.agent(app);
      const { res } = await registerAgent(agent);
      const token = cookiesOf(res).rf_rt!.value;

      const [a, b] = await Promise.all([
        request(app).post("/api/auth/refresh").set("Cookie", `rf_rt=${token}`),
        request(app).post("/api/auth/refresh").set("Cookie", `rf_rt=${token}`),
      ]);
      expect([a.status, b.status]).toEqual([200, 200]);
    });

    it("treats reuse of a rotated token as theft and revokes the whole session family", async () => {
      const agent = request.agent(app);
      const { res } = await registerAgent(agent);
      const stolen = cookiesOf(res).rf_rt!.value;

      const legit = await agent.post("/api/auth/refresh");
      const legitToken = cookiesOf(legit).rf_rt!.value;
      await ageRotation(stolen);

      const replay = await request(app).post("/api/auth/refresh").set("Cookie", `rf_rt=${stolen}`);
      expect(replay.status).toBe(401);
      expect(replay.body.error.code).toBe("SESSION_REVOKED");

      // The legitimate holder's newer token is now dead too.
      const after = await request(app)
        .post("/api/auth/refresh")
        .set("Cookie", `rf_rt=${legitToken}`);
      expect(after.status).toBe(401);
    });

    it("rejects missing and unknown refresh tokens and clears cookies", async () => {
      expect((await request(app).post("/api/auth/refresh")).status).toBe(401);
      const res = await request(app)
        .post("/api/auth/refresh")
        .set("Cookie", "rf_rt=not-a-real-token");
      expect(res.status).toBe(401);
      expect(cookiesOf(res).rf_rt?.attrs).toContain("expires=thu, 01 jan 1970");
    });
  });

  describe("logout", () => {
    it("revokes the session so its refresh token stops working", async () => {
      const agent = request.agent(app);
      const { res } = await registerAgent(agent);
      const token = cookiesOf(res).rf_rt!.value;

      expect((await agent.post("/api/auth/logout")).status).toBe(204);
      const after = await request(app).post("/api/auth/refresh").set("Cookie", `rf_rt=${token}`);
      expect(after.status).toBe(401);
      expect(after.body.error.code).toBe("SESSION_EXPIRED");
    });

    it("logout-all signs out every device", async () => {
      const { user } = await registerAgent(request.agent(app));
      const laptop = request.agent(app);
      const phone = request.agent(app);
      const credentials = { email: user.email, password: PASSWORD };
      await laptop.post("/api/auth/login").send(credentials);
      await phone.post("/api/auth/login").send(credentials);

      expect((await laptop.post("/api/auth/logout-all")).status).toBe(204);
      expect((await phone.post("/api/auth/refresh")).status).toBe(401);
    });
  });

  describe("email verification", () => {
    it("verifies with the emailed link, once", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      const token = lastEmailToken();

      const verified = await request(app).post("/api/auth/verify-email").send({ token });
      expect(verified.status).toBe(200);
      expect(verified.body.user.emailVerified).toBe(true);
      expect((await agent.get("/api/auth/me")).body.user.emailVerified).toBe(true);

      const again = await request(app).post("/api/auth/verify-email").send({ token });
      expect(again.status).toBe(400);
      expect(again.body.error.code).toBe("INVALID_TOKEN");
    });

    it("resending invalidates the previous link", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      const first = lastEmailToken();

      expect((await agent.post("/api/auth/resend-verification")).status).toBe(202);
      const second = lastEmailToken();

      expect(
        (await request(app).post("/api/auth/verify-email").send({ token: first })).status,
      ).toBe(400);
      expect(
        (await request(app).post("/api/auth/verify-email").send({ token: second })).status,
      ).toBe(200);
    });

    it("says so clearly when the confirmation email can not be sent", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
      mailer.mockRejectedValueOnce(new Error("provider rejected the address"));

      const res = await agent.post("/api/auth/resend-verification");
      spy.mockRestore();

      expect(res.status).toBe(503);
      expect(res.body.error).toMatchObject({
        code: "EMAIL_UNAVAILABLE",
        message: "We couldn't send the email right now. Try again later.",
      });
    });

    it("stores only a hash of the token", async () => {
      await registerAgent(request.agent(app));
      const token = lastEmailToken();
      const rows = await prisma.emailToken.findMany();
      expect(rows.map((r) => r.tokenHash)).toEqual([hashToken(token)]);
    });
  });

  describe("password reset", () => {
    it("does not reveal whether an account exists", async () => {
      const res = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: "ghost@example.test" });
      expect(res.status).toBe(202);
      expect(mailer).not.toHaveBeenCalled();
    });

    it("answers the same whether or not the email could be sent (no account leak)", async () => {
      const { user } = await registerAgent(request.agent(app));
      const spy = vi.spyOn(console, "error").mockImplementation(() => {});

      const unknown = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: "ghost@example.test" });

      mailer.mockRejectedValueOnce(new Error("provider rejected the address"));
      const known = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: user.email });
      spy.mockRestore();

      expect(known.status).toBe(unknown.status);
      expect(known.body).toEqual(unknown.body);
    });

    it("resets the password, signs out every device and burns the link", async () => {
      const agent = request.agent(app);
      const { user } = await registerAgent(agent);
      mailer.mockClear();

      await request(app).post("/api/auth/forgot-password").send({ email: user.email });
      const token = lastEmailToken();
      const newPassword = "a brand new password";

      const reset = await request(app)
        .post("/api/auth/reset-password")
        .send({ token, password: newPassword });
      expect(reset.status).toBe(204);

      expect((await agent.post("/api/auth/refresh")).status).toBe(401);
      const oldLogin = await request(app)
        .post("/api/auth/login")
        .send({ email: user.email, password: PASSWORD });
      expect(oldLogin.status).toBe(401);
      const newLogin = await request(app)
        .post("/api/auth/login")
        .send({ email: user.email, password: newPassword });
      expect(newLogin.status).toBe(200);
      expect(newLogin.body.user.emailVerified).toBe(true);

      const reuse = await request(app)
        .post("/api/auth/reset-password")
        .send({ token, password: "yet another password" });
      expect(reuse.status).toBe(400);
    });

    it("rejects expired links", async () => {
      const { user } = await registerAgent(request.agent(app));
      await request(app).post("/api/auth/forgot-password").send({ email: user.email });
      const token = lastEmailToken();
      await prisma.emailToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1_000) } });

      const res = await request(app)
        .post("/api/auth/reset-password")
        .send({ token, password: "a brand new password" });
      expect(res.status).toBe(400);
    });
  });

  describe("change password", () => {
    it("requires the current password", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      const res = await agent
        .post("/api/auth/change-password")
        .send({ currentPassword: "nope", newPassword: "a brand new password" });
      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual({ field: "currentPassword" });
    });

    it("keeps this device signed in and signs out the others", async () => {
      const { user } = await registerAgent(request.agent(app));
      const here = request.agent(app);
      const elsewhere = request.agent(app);
      const credentials = { email: user.email, password: PASSWORD };
      await here.post("/api/auth/login").send(credentials);
      await elsewhere.post("/api/auth/login").send(credentials);

      const res = await here
        .post("/api/auth/change-password")
        .send({ currentPassword: PASSWORD, newPassword: "a brand new password" });
      expect(res.status).toBe(200);
      expect((await here.post("/api/auth/refresh")).status).toBe(200);
      expect((await elsewhere.post("/api/auth/refresh")).status).toBe(401);
    });
  });

  describe("username availability", () => {
    it("reports taken and free usernames", async () => {
      const { user } = await registerAgent(request.agent(app));
      const taken = await request(app).get(
        `/api/auth/username-available?username=${user.username}`,
      );
      const free = await request(app).get("/api/auth/username-available?username=nobody_here");
      expect(taken.body.available).toBe(false);
      expect(free.body.available).toBe(true);
    });
  });

  describe("CSRF origin check", () => {
    it("blocks state-changing requests from other sites", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .set("Origin", "https://evil.example")
        .send({ email: "a@b.test", password: "x" });
      expect(res.status).toBe(403);
    });

    it("allows requests from the web app's origin", async () => {
      const { user } = await registerAgent(request.agent(app));
      const res = await request(app)
        .post("/api/auth/login")
        .set("Origin", "http://localhost:3000")
        .send({ email: user.email, password: PASSWORD });
      expect(res.status).toBe(200);
    });
  });
});
