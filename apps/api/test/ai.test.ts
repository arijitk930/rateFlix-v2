import createError from "http-errors";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { completeJson } from "../src/lib/ai";
import { clearCache } from "../src/lib/cache";
import { prisma } from "../src/lib/prisma";
import { tmdbGet } from "../src/lib/tmdb/client";
import { tmdbDetail, tmdbListItem, tmdbPage } from "./fixtures";
import { registerAgent } from "./helpers/auth";
import { hasTestDb, resetDb } from "./helpers/db";

const ai = vi.hoisted(() => ({ enabled: true }));

vi.mock("../src/lib/ai", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/ai")>()),
  get isAiEnabled() {
    return ai.enabled;
  },
  completeJson: vi.fn(),
}));
vi.mock("../src/lib/tmdb/client", () => ({ tmdbGet: vi.fn() }));
vi.mock("../src/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/lib/email")>()),
  sendEmail: vi.fn(async () => {}),
}));

const model = vi.mocked(completeJson);
const tmdb = vi.mocked(tmdbGet);
const app = createApp();

const GENRES = [
  { id: 28, name: "Action" },
  { id: 35, name: "Comedy" },
  { id: 10749, name: "Romance" },
  { id: 878, name: "Science Fiction" },
];

function fakeTmdb() {
  tmdb.mockImplementation(async (path: string) => {
    if (path === "/genre/movie/list") return { genres: GENRES };
    if (path === "/discover/movie")
      return tmdbPage([tmdbListItem({ id: 101, title: "Discovered" })]);
    if (path === "/search/movie")
      return tmdbPage([tmdbListItem({ id: 27205, title: "Inception" })]);
    if (path === "/movie/27205/recommendations") {
      return tmdbPage([
        tmdbListItem({ id: 201, title: "Sci-fi pick", genre_ids: [878] }),
        tmdbListItem({ id: 202, title: "Romance pick", genre_ids: [10749] }),
      ]);
    }
    const detail = path.match(/^\/movie\/(\d+)$/);
    if (detail) return tmdbDetail({ id: Number(detail[1]), title: `Movie ${detail[1]}` });
    throw new Error(`unexpected TMDB path ${path}`);
  });
}

const SUMMARY = {
  summary: "Reviewers love the visuals and the score, though some find the middle act slow.",
  praised: ["Stunning visuals", "Memorable score"],
  criticized: ["Slow middle act"],
};

async function reviewers(count: number, movieId = 1, spoilerIndexes: number[] = []) {
  for (let i = 0; i < count; i += 1) {
    const agent = request.agent(app);
    await registerAgent(agent);
    await agent.put(`/api/movies/${movieId}/rating`).send({ score: 8 });
    await agent.post(`/api/movies/${movieId}/reviews`).send({
      body: `Review number ${i}, with real thoughts.`,
      hasSpoilers: spoilerIndexes.includes(i),
    });
  }
}

beforeEach(() => {
  clearCache();
  model.mockReset();
  tmdb.mockReset();
  fakeTmdb();
  ai.enabled = true;
});

describe.skipIf(!hasTestDb)("AI review summary", () => {
  beforeEach(() => resetDb());
  afterAll(() => prisma.$disconnect());

  it("waits for enough reviews before calling the model", async () => {
    await reviewers(2);
    const res = await request(app).get("/api/movies/1/ai-summary");
    expect(res.body).toEqual({ status: "not_enough_reviews", reviewCount: 2, needed: 3 });
    expect(model).not.toHaveBeenCalled();
  });

  it("summarises reviews, leaving spoiler-flagged ones out of the prompt", async () => {
    await reviewers(4, 1, [3]);
    model.mockResolvedValueOnce(SUMMARY);

    const res = await request(app).get("/api/movies/1/ai-summary");
    expect(res.body).toMatchObject({ status: "ready", ...SUMMARY, basedOn: 4 });

    const prompt = model.mock.calls[0]![0].user;
    expect(prompt).toContain("Review number 0");
    expect(prompt).toContain("[8/10]");
    expect(prompt).not.toContain("Review number 3");
    expect(model.mock.calls[0]![0].model).toBe("quality");
  });

  it("serves the stored summary until enough new reviews arrive", async () => {
    await reviewers(3);
    model.mockResolvedValue(SUMMARY);

    await request(app).get("/api/movies/1/ai-summary");
    await request(app).get("/api/movies/1/ai-summary");
    expect(model).toHaveBeenCalledTimes(1);

    await reviewers(2); // 5 reviews: +2 is below the threshold of 3
    clearCache();
    await request(app).get("/api/movies/1/ai-summary");
    expect(model).toHaveBeenCalledTimes(1);

    await reviewers(1); // 6 reviews: +3 triggers a refresh
    clearCache();
    const refreshed = await request(app).get("/api/movies/1/ai-summary");
    expect(model).toHaveBeenCalledTimes(2);
    expect(refreshed.body.basedOn).toBe(6);
  });

  it("reports unavailable without a key, and on model failure keeps the error safe", async () => {
    ai.enabled = false;
    expect((await request(app).get("/api/movies/1/ai-summary")).body).toEqual({
      status: "unavailable",
    });

    ai.enabled = true;
    await reviewers(3);
    model.mockRejectedValueOnce(
      createError(502, "The AI assistant couldn't answer just now", { code: "AI_UNAVAILABLE" }),
    );
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).get("/api/movies/1/ai-summary");
    spy.mockRestore();
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe("AI_UNAVAILABLE");
  });
});

describe("AI discover", () => {
  it("maps the model's genres to real ids and drops invented ones", async () => {
    model.mockResolvedValueOnce({
      label: "Cosy 90s romantic comedies",
      genres: ["Romance", "comedy", "Romantic Comedy"],
      matchAllGenres: true,
      yearFrom: 1999,
      yearTo: 1990,
      sort: "rating",
      similarTo: null,
    });

    const res = await request(app).post("/api/ai/discover").send({ prompt: "cosy 90s rom-coms" });
    expect(res.status).toBe(200);
    expect(res.body.interpretation).toEqual({
      label: "Cosy 90s romantic comedies",
      genres: [
        { id: 10749, name: "Romance" },
        { id: 35, name: "Comedy" },
      ],
      yearFrom: 1990, // swapped into order
      yearTo: 1999,
      sort: "rating",
      similarTo: null,
    });
    expect(tmdb).toHaveBeenCalledWith(
      "/discover/movie",
      expect.objectContaining({
        with_genres: "35,10749",
        "primary_release_date.gte": "1990-01-01",
        "primary_release_date.lte": "1999-12-31",
        sort_by: "vote_average.desc",
      }),
    );
    expect(res.body.results.map((m: { title: string }) => m.title)).toEqual(["Discovered"]);
  });

  it("finds films like a named title, respecting genre limits", async () => {
    model.mockResolvedValueOnce({
      label: "Sci-fi like Inception",
      genres: ["Science Fiction"],
      matchAllGenres: false,
      yearFrom: null,
      yearTo: null,
      sort: "popularity",
      similarTo: "Inception",
    });
    const res = await request(app)
      .post("/api/ai/discover")
      .send({ prompt: "sci-fi like inception" });
    expect(res.body.interpretation.similarTo).toEqual({ id: 27205, title: "Inception" });
    expect(res.body.results.map((m: { title: string }) => m.title)).toEqual(["Sci-fi pick"]);
  });

  it("validates the prompt and passes model failures through safely", async () => {
    expect((await request(app).post("/api/ai/discover").send({ prompt: "x" })).status).toBe(400);
    model.mockRejectedValueOnce(
      createError(503, "The AI assistant is busy. Try again in a minute.", { code: "AI_BUSY" }),
    );
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).post("/api/ai/discover").send({ prompt: "something fun" });
    spy.mockRestore();
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe("AI_BUSY");
  });
});

describe.skipIf(!hasTestDb)("AI spoiler check", () => {
  beforeEach(() => resetDb());

  it("requires sign-in", async () => {
    const res = await request(app)
      .post("/api/ai/spoiler-check")
      .send({ movieId: 1, body: "x".repeat(50) });
    expect(res.status).toBe(401);
  });

  it("returns the model's verdict with the premise as context", async () => {
    const agent = request.agent(app);
    await registerAgent(agent);
    model.mockResolvedValueOnce({ hasSpoilers: true, reason: "It describes how the film ends." });

    const res = await agent.post("/api/ai/spoiler-check").send({
      movieId: 27205,
      body: "The ending reveals that the whole thing was a dream all along.",
    });
    expect(res.body).toEqual({ hasSpoilers: true, reason: "It describes how the film ends." });
    expect(model.mock.calls[0]![0].user).toContain("Official premise:");
  });

  it("asks for more text before checking", async () => {
    const agent = request.agent(app);
    await registerAgent(agent);
    const res = await agent.post("/api/ai/spoiler-check").send({ movieId: 1, body: "Too short" });
    expect(res.status).toBe(400);
    expect(model).not.toHaveBeenCalled();
  });
});
