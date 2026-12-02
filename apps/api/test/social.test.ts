import createError from "http-errors";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { clearCache } from "../src/lib/cache";
import { prisma } from "../src/lib/prisma";
import { tmdbGet } from "../src/lib/tmdb/client";
import { tmdbDetail, tmdbListItem, tmdbPage } from "./fixtures";
import { registerAgent } from "./helpers/auth";
import { hasTestDb, resetDb } from "./helpers/db";

vi.mock("../src/lib/tmdb/client", () => ({ tmdbGet: vi.fn() }));
vi.mock("../src/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/email")>()),
  sendEmail: vi.fn(async () => {}),
}));

const tmdb = vi.mocked(tmdbGet);
const app = createApp();

/** TMDB stand-in: movies 1–50 exist; 999 doesn't. */
const similar = new Map<number, number[]>();
function fakeTmdb() {
  tmdb.mockImplementation(async (path: string) => {
    const detail = path.match(/^\/movie\/(\d+)$/);
    if (detail) {
      const id = Number(detail[1]);
      if (id > 50) throw createError(404, "Not found");
      return tmdbDetail({
        id,
        title: `Movie ${id}`,
        genres: id % 2 ? [{ id: 28, name: "Action" }] : [{ id: 18, name: "Drama" }],
      });
    }
    const recs = path.match(/^\/movie\/(\d+)\/recommendations$/);
    if (recs) {
      const ids = similar.get(Number(recs[1])) ?? [];
      return tmdbPage(ids.map((id) => tmdbListItem({ id, title: `Movie ${id}` })));
    }
    if (path === "/trending/movie/day") {
      return tmdbPage([tmdbListItem({ id: 40, title: "Trending" })]);
    }
    throw new Error(`unexpected TMDB path ${path}`);
  });
}

async function signUp() {
  const agent = request.agent(app);
  const { user } = await registerAgent(agent);
  return { agent, user };
}

const rate = (agent: ReturnType<typeof request.agent>, movieId: number, score: number) =>
  agent.put(`/api/movies/${movieId}/rating`).send({ score });

const review = (
  agent: ReturnType<typeof request.agent>,
  movieId: number,
  body = "A genuinely great film.",
) => agent.post(`/api/movies/${movieId}/reviews`).send({ body });

describe.skipIf(!hasTestDb)("social", () => {
  beforeEach(async () => {
    await resetDb();
    clearCache();
    tmdb.mockReset();
    similar.clear();
    fakeTmdb();
  });
  afterAll(() => prisma.$disconnect());

  describe("ratings and the community score", () => {
    it("keeps the community score exact through create, update and delete", async () => {
      const a = await signUp();
      const b = await signUp();

      expect((await rate(a.agent, 1, 8)).body.community).toEqual({ average: 8, count: 1 });
      expect((await rate(b.agent, 1, 6)).body.community).toEqual({ average: 7, count: 2 });
      expect((await rate(a.agent, 1, 10)).body.community).toEqual({ average: 8, count: 2 });

      const removed = await a.agent.delete("/api/movies/1/rating");
      expect(removed.body.community).toEqual({ average: 6, count: 1 });

      const movie = await request(app).get("/api/movies/1");
      expect(movie.body.community).toEqual({ average: 6, count: 1 });
    });

    it("stays exact when many people rate the same movie at once", async () => {
      const users = await Promise.all(Array.from({ length: 8 }, signUp));
      await Promise.all(users.map((u, i) => rate(u.agent, 2, (i % 10) + 1)));

      const stats = await prisma.movieStats.findUniqueOrThrow({ where: { movieId: 2 } });
      expect(stats.ratingCount).toBe(8);
      expect(stats.ratingSum).toBe(1 + 2 + 3 + 4 + 5 + 6 + 7 + 8);
    });

    it("stores a local movie snapshot on first rating", async () => {
      const { agent } = await signUp();
      await rate(agent, 3, 7);
      const movie = await prisma.movie.findUniqueOrThrow({ where: { tmdbId: 3 } });
      expect(movie).toMatchObject({ title: "Movie 3", releaseYear: 2010 });
    });

    it("records and clears the watched date", async () => {
      const { agent } = await signUp();
      const withDate = await agent
        .put("/api/movies/4/rating")
        .send({ score: 7, watchedOn: "2024-03-09" });
      expect(withDate.body.rating).toMatchObject({ score: 7, watchedOn: "2024-03-09" });

      // Omitting watchedOn keeps it; null clears it.
      expect((await rate(agent, 4, 8)).body.rating.watchedOn).toBe("2024-03-09");
      const cleared = await agent.put("/api/movies/4/rating").send({ score: 8, watchedOn: null });
      expect(cleared.body.rating.watchedOn).toBeNull();
    });

    it("validates scores, dates and movie ids", async () => {
      const { agent } = await signUp();
      expect((await rate(agent, 1, 11)).status).toBe(400);
      expect((await rate(agent, 1, 0)).status).toBe(400);
      const future = await agent
        .put("/api/movies/1/rating")
        .send({ score: 5, watchedOn: "2999-01-01" });
      expect(future.status).toBe(400);

      const unknown = await rate(agent, 999, 5);
      expect(unknown.status).toBe(404);
      expect(await prisma.rating.count()).toBe(0);
    });

    it("requires sign-in", async () => {
      expect((await request(app).put("/api/movies/1/rating").send({ score: 5 })).status).toBe(401);
    });

    it("lists a user's ratings newest first with cursor pagination", async () => {
      const { agent, user } = await signUp();
      for (const id of [1, 2, 3]) await rate(agent, id, id + 5);

      const first = await request(app).get(`/api/users/${user.username}/ratings?limit=2`);
      expect(first.body.items.map((r: { movie: { id: number } }) => r.movie.id)).toEqual([3, 2]);
      expect(first.body.nextCursor).toEqual(expect.any(String));

      const second = await request(app).get(
        `/api/users/${user.username}/ratings?limit=2&cursor=${first.body.nextCursor}`,
      );
      expect(second.body.items.map((r: { movie: { id: number } }) => r.movie.id)).toEqual([1]);
      expect(second.body.nextCursor).toBeNull();
    });

    it("rejects tampered cursors", async () => {
      const { user } = await signUp();
      const res = await request(app).get(`/api/users/${user.username}/ratings?cursor=garbage`);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("INVALID_CURSOR");
    });
  });

  describe("reviews", () => {
    it("creates a review that shows the author's rating", async () => {
      const { agent, user } = await signUp();
      await rate(agent, 1, 9);
      const res = await review(agent, 1);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        body: "A genuinely great film.",
        hasSpoilers: false,
        likeCount: 0,
        authorRating: 9,
        author: { username: user.username },
        movie: { id: 1, title: "Movie 1" },
      });
      const stats = await prisma.movieStats.findUniqueOrThrow({ where: { movieId: 1 } });
      expect(stats.reviewCount).toBe(1);
    });

    it("allows one review per movie per user", async () => {
      const { agent } = await signUp();
      const first = await review(agent, 1);
      const second = await review(agent, 1);
      expect(second.status).toBe(409);
      expect(second.body.error).toMatchObject({
        code: "REVIEW_EXISTS",
        details: { reviewId: first.body.id },
      });
    });

    it("only lets the author edit or delete", async () => {
      const author = await signUp();
      const other = await signUp();
      const { body: created } = await review(author.agent, 1);

      expect(
        (await other.agent.patch(`/api/reviews/${created.id}`).send({ hasSpoilers: true })).status,
      ).toBe(403);
      expect((await other.agent.delete(`/api/reviews/${created.id}`)).status).toBe(403);

      const edited = await author.agent
        .patch(`/api/reviews/${created.id}`)
        .send({ body: "Even better the second time.", hasSpoilers: true });
      expect(edited.body).toMatchObject({
        body: "Even better the second time.",
        hasSpoilers: true,
      });

      expect((await author.agent.delete(`/api/reviews/${created.id}`)).status).toBe(204);
      const stats = await prisma.movieStats.findUniqueOrThrow({ where: { movieId: 1 } });
      expect(stats.reviewCount).toBe(0);
    });

    it("rejects reviews that are too short", async () => {
      const { agent } = await signUp();
      expect((await review(agent, 1, "meh")).status).toBe(400);
    });

    it("handles likes idempotently and reports likedByMe per viewer", async () => {
      const author = await signUp();
      const fan = await signUp();
      const { body: created } = await review(author.agent, 1);

      expect((await author.agent.post(`/api/reviews/${created.id}/like`)).status).toBe(400);

      await fan.agent.post(`/api/reviews/${created.id}/like`);
      const twice = await fan.agent.post(`/api/reviews/${created.id}/like`);
      expect(twice.body).toEqual({ liked: true, likeCount: 1 });

      const asFan = await fan.agent.get("/api/movies/1/reviews");
      const asAnon = await request(app).get("/api/movies/1/reviews");
      // A like is not an edit: updatedAt must not move.
      expect(asAnon.body.items[0].updatedAt).toBe(created.updatedAt);
      expect(asFan.body.items[0].likedByMe).toBe(true);
      expect(asAnon.body.items[0].likedByMe).toBe(false);

      const unliked = await fan.agent.delete(`/api/reviews/${created.id}/like`);
      expect(unliked.body).toEqual({ liked: false, likeCount: 0 });
      const again = await fan.agent.delete(`/api/reviews/${created.id}/like`);
      expect(again.body.likeCount).toBe(0);
    });

    it("sorts by recency or by likes, with pagination", async () => {
      const users = await Promise.all([signUp(), signUp(), signUp()]);
      const ids: string[] = [];
      for (const u of users) ids.push((await review(u.agent, 1)).body.id);
      // Most liked: the first review (2 likes), then the second (1 like).
      await users[1]!.agent.post(`/api/reviews/${ids[0]}/like`);
      await users[2]!.agent.post(`/api/reviews/${ids[0]}/like`);
      await users[0]!.agent.post(`/api/reviews/${ids[1]}/like`);

      const recent = await request(app).get("/api/movies/1/reviews?sort=recent");
      expect(recent.body.items.map((r: { id: string }) => r.id)).toEqual([ids[2], ids[1], ids[0]]);

      const top1 = await request(app).get("/api/movies/1/reviews?sort=top&limit=2");
      expect(top1.body.items.map((r: { id: string }) => r.id)).toEqual([ids[0], ids[1]]);
      const top2 = await request(app).get(
        `/api/movies/1/reviews?sort=top&limit=2&cursor=${top1.body.nextCursor}`,
      );
      expect(top2.body.items.map((r: { id: string }) => r.id)).toEqual([ids[2]]);
      expect(top2.body.nextCursor).toBeNull();
    });

    it("lists recent reviews across movies and per user", async () => {
      const a = await signUp();
      const b = await signUp();
      await review(a.agent, 1);
      await review(b.agent, 2);

      const recent = await request(app).get("/api/reviews/recent");
      expect(recent.body.items).toHaveLength(2);
      const mine = await request(app).get(`/api/users/${a.user.username}/reviews`);
      expect(mine.body.items.map((r: { movie: { id: number } }) => r.movie.id)).toEqual([1]);
    });
  });

  describe("watchlist and personal state", () => {
    it("adds idempotently, lists newest first and removes", async () => {
      const { agent } = await signUp();
      await agent.put("/api/me/watchlist/1");
      await agent.put("/api/me/watchlist/2");
      await agent.put("/api/me/watchlist/1");

      const list = await agent.get("/api/me/watchlist");
      expect(list.body.items.map((i: { movie: { id: number } }) => i.movie.id)).toEqual([2, 1]);
      expect(list.headers["cache-control"]).toBe("private, no-store");

      await agent.delete("/api/me/watchlist/2");
      expect((await agent.get("/api/me/watchlist")).body.items).toHaveLength(1);
    });

    it("returns the signed-in user's state for one movie and badges for many", async () => {
      const { agent } = await signUp();
      await rate(agent, 1, 9);
      await review(agent, 1);
      await agent.put("/api/me/watchlist/2");

      const state = await agent.get("/api/me/movies/1");
      expect(state.body).toMatchObject({
        rating: { score: 9 },
        inWatchlist: false,
        review: { body: "A genuinely great film." },
      });

      const badges = await agent.get("/api/me/movies?ids=1,2,3");
      expect(badges.body).toEqual({
        1: { score: 9, inWatchlist: false },
        2: { score: null, inWatchlist: true },
        3: { score: null, inWatchlist: false },
      });
    });

    it("requires sign-in", async () => {
      expect((await request(app).get("/api/me/watchlist")).status).toBe(401);
      expect((await request(app).get("/api/me/movies/1")).status).toBe(401);
    });
  });

  describe("follows and feed", () => {
    it("follows idempotently and reflects it on profiles", async () => {
      const fan = await signUp();
      const critic = await signUp();

      await fan.agent.post(`/api/users/${critic.user.username}/follow`);
      await fan.agent.post(`/api/users/${critic.user.username}/follow`);

      const profile = await fan.agent.get(`/api/users/${critic.user.username}`);
      expect(profile.body).toMatchObject({
        isFollowing: true,
        isMe: false,
        stats: { followers: 1 },
      });
      expect(profile.headers["cache-control"]).toBe("private, no-store");

      const followers = await request(app).get(`/api/users/${critic.user.username}/followers`);
      expect(followers.body.items.map((u: { username: string }) => u.username)).toEqual([
        fan.user.username,
      ]);
      const following = await request(app).get(`/api/users/${fan.user.username}/following`);
      expect(following.body.items).toHaveLength(1);

      await fan.agent.delete(`/api/users/${critic.user.username}/follow`);
      expect((await fan.agent.get(`/api/users/${critic.user.username}`)).body.isFollowing).toBe(
        false,
      );
    });

    it("can't follow yourself; own profile says isMe", async () => {
      const me = await signUp();
      expect((await me.agent.post(`/api/users/${me.user.username}/follow`)).status).toBe(400);
      expect((await me.agent.get(`/api/users/${me.user.username}`)).body.isMe).toBe(true);
    });

    it("shows ratings and reviews from people you follow, newest first", async () => {
      const fan = await signUp();
      const critic = await signUp();
      const stranger = await signUp();
      await fan.agent.post(`/api/users/${critic.user.username}/follow`);

      await rate(critic.agent, 1, 8);
      await review(critic.agent, 2);
      await rate(stranger.agent, 3, 2);

      const feed = await fan.agent.get("/api/feed");
      expect(
        feed.body.items.map((i: { type: string; movie: { id: number } }) => [i.type, i.movie.id]),
      ).toEqual([
        ["review", 2],
        ["rating", 1],
      ]);

      const page1 = await fan.agent.get("/api/feed?limit=1");
      const page2 = await fan.agent.get(`/api/feed?limit=1&cursor=${page1.body.nextCursor}`);
      expect(page2.body.items[0]).toMatchObject({ type: "rating", score: 8 });
      expect(page2.body.nextCursor).toBeNull();
    });

    it("returns an empty feed when following nobody", async () => {
      const { agent } = await signUp();
      expect((await agent.get("/api/feed")).body).toEqual({ items: [], nextCursor: null });
    });
  });

  describe("profile stats", () => {
    it("summarizes score distribution, genres and activity", async () => {
      const { agent, user } = await signUp();
      await rate(agent, 1, 8); // Action
      await rate(agent, 3, 8); // Action
      await rate(agent, 2, 4); // Drama

      const res = await request(app).get(`/api/users/${user.username}/stats`);
      expect(res.body.distribution).toHaveLength(10);
      expect(res.body.distribution[7]).toEqual({ score: 8, count: 2 });
      expect(res.body.averageScore).toBe(6.7);
      expect(res.body.topGenres).toEqual([
        { id: 28, name: "Action", count: 2 },
        { id: 18, name: "Drama", count: 1 },
      ]);
      expect(res.body.perMonth).toHaveLength(12);
      expect(res.body.perMonth.at(-1).count).toBe(3);
    });
  });

  describe("recommendations", () => {
    it("recommends from your top-rated movies, minus what you've seen or saved", async () => {
      const { agent } = await signUp();
      similar.set(1, [10, 11, 12]);
      similar.set(2, [11, 13]);
      await rate(agent, 1, 9);
      await rate(agent, 2, 8);
      await rate(agent, 12, 5); // already seen
      await agent.put("/api/me/watchlist/13"); // already saved

      const res = await agent.get("/api/me/recommendations");
      expect(res.body.basedOn.map((m: { id: number }) => m.id)).toEqual([1, 2]);
      // 11 is suggested by both seeds, so it ranks first.
      expect(res.body.results.map((m: { id: number }) => m.id)).toEqual([11, 10]);
    });

    it("falls back to trending for new users", async () => {
      const { agent } = await signUp();
      const res = await agent.get("/api/me/recommendations");
      expect(res.body.basedOn).toEqual([]);
      expect(res.body.results[0].title).toBe("Trending");
    });
  });

  describe("v2 localStorage import", () => {
    it("imports new items, keeps existing ratings and skips unknown movies", async () => {
      const { agent } = await signUp();
      await rate(agent, 1, 5);

      const res = await agent.post("/api/me/import-local").send({
        watchlist: [1, 2, 999],
        ratings: [
          { movieId: 1, score: 10 },
          { movieId: 3, score: 7 },
        ],
      });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        watchlist: { imported: 2, skipped: 1 },
        ratings: { imported: 1, skipped: 1 },
      });

      const state = await agent.get("/api/me/movies?ids=1,3");
      expect(state.body["1"].score).toBe(5); // server data wins
      expect(state.body["3"].score).toBe(7);
      const stats = await prisma.movieStats.findUniqueOrThrow({ where: { movieId: 3 } });
      expect(stats.ratingCount).toBe(1);
    });
  });
});
