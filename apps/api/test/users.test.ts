import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { registerAgent } from "./helpers/auth";
import { hasTestDb, resetDb } from "./helpers/db";

const cloudinary = vi.hoisted(() => ({
  configured: true,
  uploadAvatar: vi.fn(),
  deleteImage: vi.fn(async () => {}),
}));

vi.mock("../src/lib/cloudinary", () => ({
  get isCloudinaryConfigured() {
    return cloudinary.configured;
  },
  uploadAvatar: cloudinary.uploadAvatar,
  deleteImage: cloudinary.deleteImage,
}));

vi.mock("../src/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/email")>()),
  sendEmail: vi.fn(async () => {}),
}));

const app = createApp();
// Smallest valid PNG header is enough: the real content check happens at Cloudinary.
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

describe.skipIf(!hasTestDb)("users", () => {
  beforeEach(async () => {
    await resetDb();
    cloudinary.configured = true;
    cloudinary.uploadAvatar.mockReset();
    cloudinary.deleteImage.mockClear();
  });
  afterAll(() => prisma.$disconnect());

  describe("GET /users/:username", () => {
    it("returns a public profile without private fields", async () => {
      const { user } = await registerAgent(request.agent(app));
      const res = await request(app).get(`/api/users/${user.username}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        username: user.username,
        displayName: user.displayName,
        stats: { ratings: 0, reviews: 0, followers: 0, following: 0 },
      });
      expect(res.body).not.toHaveProperty("email");
      expect(res.body).not.toHaveProperty("id");
    });

    it("404s for unknown users", async () => {
      expect((await request(app).get("/api/users/nobody_here")).status).toBe(404);
    });
  });

  describe("PATCH /me", () => {
    it("updates the profile", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      const res = await agent
        .patch("/api/me")
        .send({ displayName: "  New Name ", bio: "Horror fan." });
      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({ displayName: "New Name", bio: "Horror fan." });
    });

    it("clears the bio with an empty string", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      await agent.patch("/api/me").send({ bio: "something" });
      const res = await agent.patch("/api/me").send({ bio: "   " });
      expect(res.body.user.bio).toBeNull();
    });

    it("refuses a username someone else has", async () => {
      const { user: other } = await registerAgent(request.agent(app));
      const agent = request.agent(app);
      await registerAgent(agent);
      const res = await agent.patch("/api/me").send({ username: other.username });
      expect(res.status).toBe(409);
      expect(res.body.error.details).toEqual({ field: "username" });
    });

    it("requires sign-in and a non-empty body", async () => {
      expect((await request(app).patch("/api/me").send({ bio: "x" })).status).toBe(401);
      const agent = request.agent(app);
      await registerAgent(agent);
      expect((await agent.patch("/api/me").send({})).status).toBe(400);
    });
  });

  describe("avatar", () => {
    it("uploads to Cloudinary and stores the URL", async () => {
      cloudinary.uploadAvatar.mockResolvedValueOnce({
        url: "https://res.cloudinary.com/a.png",
        publicId: "a",
      });
      const agent = request.agent(app);
      await registerAgent(agent);

      const res = await agent
        .post("/api/me/avatar")
        .attach("avatar", PNG, { filename: "me.png", contentType: "image/png" });
      expect(res.status).toBe(200);
      expect(res.body.user.avatarUrl).toBe("https://res.cloudinary.com/a.png");
      expect(cloudinary.uploadAvatar).toHaveBeenCalledWith(expect.any(Buffer), expect.any(String));
    });

    it("deletes the previous image when replacing or removing it", async () => {
      cloudinary.uploadAvatar
        .mockResolvedValueOnce({ url: "https://res.cloudinary.com/1.png", publicId: "first" })
        .mockResolvedValueOnce({ url: "https://res.cloudinary.com/2.png", publicId: "second" });
      const agent = request.agent(app);
      await registerAgent(agent);
      const upload = () =>
        agent
          .post("/api/me/avatar")
          .attach("avatar", PNG, { filename: "a.png", contentType: "image/png" });

      await upload();
      await upload();
      expect(cloudinary.deleteImage).toHaveBeenCalledWith("first");

      const removed = await agent.delete("/api/me/avatar");
      expect(removed.body.user.avatarUrl).toBeNull();
      expect(cloudinary.deleteImage).toHaveBeenCalledWith("second");
    });

    it("rejects non-image files", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      const res = await agent
        .post("/api/me/avatar")
        .attach("avatar", Buffer.from("hello"), { filename: "x.txt", contentType: "text/plain" });
      expect(res.status).toBe(415);
      expect(cloudinary.uploadAvatar).not.toHaveBeenCalled();
    });

    it("rejects files over 2 MB", async () => {
      const agent = request.agent(app);
      await registerAgent(agent);
      const res = await agent
        .post("/api/me/avatar")
        .attach("avatar", Buffer.alloc(2 * 1024 * 1024 + 1), {
          filename: "big.png",
          contentType: "image/png",
        });
      expect(res.status).toBe(413);
    });

    it("responds 503 when uploads aren't configured", async () => {
      cloudinary.configured = false;
      const agent = request.agent(app);
      await registerAgent(agent);
      const res = await agent
        .post("/api/me/avatar")
        .attach("avatar", PNG, { filename: "a.png", contentType: "image/png" });
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe("UPLOADS_DISABLED");
    });
  });
});
