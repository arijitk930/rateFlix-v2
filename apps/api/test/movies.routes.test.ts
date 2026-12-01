import createError from "http-errors";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { clearCache } from "../src/lib/cache";
import { tmdbGet } from "../src/lib/tmdb/client";
import { tmdbDetail, tmdbListItem, tmdbPage } from "./fixtures";

vi.mock("../src/lib/tmdb/client", () => ({ tmdbGet: vi.fn() }));
// These tests cover the TMDB side; the community score comes from the DB.
vi.mock("../src/modules/library/movie-store", () => ({
  getCommunityScore: vi.fn(async () => ({ average: 7.5, count: 2 })),
}));

const tmdb = vi.mocked(tmdbGet);
const app = createApp();

beforeEach(() => {
  clearCache();
  tmdb.mockReset();
});

describe("GET /api/movies/lists/:kind", () => {
  it("returns a mapped, paged list from the matching TMDB endpoint", async () => {
    tmdb.mockResolvedValueOnce(tmdbPage());
    const res = await request(app).get("/api/movies/lists/top_rated?page=2");

    expect(res.status).toBe(200);
    expect(tmdb).toHaveBeenCalledWith("/movie/top_rated", { page: 2 });
    expect(res.body).toMatchObject({
      page: 1,
      totalPages: 3,
      results: [{ id: 27205, year: 2010 }],
    });
    expect(res.headers["cache-control"]).toMatch(/^public, max-age=300/);
  });

  it("uses the trending endpoint for trending", async () => {
    tmdb.mockResolvedValueOnce(tmdbPage());
    await request(app).get("/api/movies/lists/trending");
    expect(tmdb).toHaveBeenCalledWith("/trending/movie/day", { page: 1 });
  });

  it("rejects unknown list kinds without calling TMDB", async () => {
    const res = await request(app).get("/api/movies/lists/now_playing");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(tmdb).not.toHaveBeenCalled();
  });

  it("rejects out-of-range pages", async () => {
    const res = await request(app).get("/api/movies/lists/popular?page=501");
    expect(res.status).toBe(400);
  });

  it("serves repeat requests from cache", async () => {
    tmdb.mockResolvedValue(tmdbPage());
    await request(app).get("/api/movies/lists/popular");
    await request(app).get("/api/movies/lists/popular");
    expect(tmdb).toHaveBeenCalledTimes(1);
  });
});

describe("GET /api/movies/:id", () => {
  it("fetches details, credits and videos in one call", async () => {
    tmdb.mockResolvedValueOnce(tmdbDetail());
    const res = await request(app).get("/api/movies/27205");

    expect(res.status).toBe(200);
    expect(tmdb).toHaveBeenCalledTimes(1);
    expect(tmdb).toHaveBeenCalledWith("/movie/27205", { append_to_response: "credits,videos" });
    expect(res.body).toMatchObject({
      id: 27205,
      runtime: 148,
      trailer: { key: "trailer-key" },
      community: { average: 7.5, count: 2 },
    });
  });

  it("rejects non-numeric ids, so no other TMDB path can be reached", async () => {
    const res = await request(app).get("/api/movies/..%2F..%2Faccount");
    expect(res.status).toBe(400);
    expect(tmdb).not.toHaveBeenCalled();
  });

  it("passes through upstream 404s", async () => {
    tmdb.mockRejectedValueOnce(createError(404, "Not found"));
    const res = await request(app).get("/api/movies/999999999");
    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({ code: "NOT_FOUND", message: "Not found" });
  });

  it("hides internal error details for upstream failures", async () => {
    tmdb.mockRejectedValueOnce(createError(502, "The movie database is unavailable"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).get("/api/movies/1");
    spy.mockRestore();
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe("BAD_GATEWAY");
  });
});

describe("GET /api/movies/trailers", () => {
  it("builds trailer cards from trending movies, skipping ones without trailers", async () => {
    tmdb.mockImplementation(async (path) => {
      if (path === "/trending/movie/day") {
        return tmdbPage([
          tmdbListItem({ id: 1 }),
          tmdbListItem({ id: 2 }),
          tmdbListItem({ id: 3 }),
        ]);
      }
      if (path === "/movie/2") return tmdbDetail({ id: 2, videos: { results: [] } });
      if (path === "/movie/3") throw createError(404);
      return tmdbDetail({ id: 1, title: "Has Trailer" });
    });

    const res = await request(app).get("/api/movies/trailers");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      {
        movieId: 1,
        title: "Has Trailer",
        backdropPath: "/backdrop.jpg",
        trailer: { key: "trailer-key", name: "Official Trailer", site: "YouTube" },
      },
    ]);
  });
});

describe("GET /api/search", () => {
  it("requires a query", async () => {
    const res = await request(app).get("/api/search?q=%20%20");
    expect(res.status).toBe(400);
    expect(tmdb).not.toHaveBeenCalled();
  });

  it("searches with adult content excluded", async () => {
    tmdb.mockResolvedValueOnce(tmdbPage());
    const res = await request(app).get("/api/search?q=F1");
    expect(res.status).toBe(200);
    expect(tmdb).toHaveBeenCalledWith("/search/movie", {
      query: "f1",
      page: 1,
      include_adult: false,
    });
  });
});

describe("GET /api/discover", () => {
  it("maps sort=rating to vote_average with a 1000-vote floor and passes filters", async () => {
    tmdb.mockResolvedValueOnce(tmdbPage());
    await request(app).get("/api/discover?genre=28&year=2010&sort=rating&page=3");
    expect(tmdb).toHaveBeenCalledWith(
      "/discover/movie",
      expect.objectContaining({
        sort_by: "vote_average.desc",
        "vote_count.gte": 1000,
        with_genres: 28,
        primary_release_year: 2010,
        page: 3,
        include_adult: false,
      }),
    );
  });

  it("defaults to popularity", async () => {
    tmdb.mockResolvedValueOnce(tmdbPage());
    await request(app).get("/api/discover");
    expect(tmdb).toHaveBeenCalledWith(
      "/discover/movie",
      expect.objectContaining({ sort_by: "popularity.desc", page: 1 }),
    );
  });

  it("rejects invalid filters", async () => {
    expect((await request(app).get("/api/discover?sort=random")).status).toBe(400);
    expect((await request(app).get("/api/discover?year=abc")).status).toBe(400);
  });
});

describe("GET /api/genres", () => {
  it("returns the genre list", async () => {
    tmdb.mockResolvedValueOnce({ genres: [{ id: 28, name: "Action" }] });
    const res = await request(app).get("/api/genres");
    expect(res.body).toEqual([{ id: 28, name: "Action" }]);
    expect(res.headers["cache-control"]).toMatch(/max-age=3600/);
  });
});
