import { describe, expect, it } from "vitest";
import {
  pickTrailer,
  toMovieDetail,
  toMovieSummary,
  toPaged,
} from "../src/modules/movies/movies.mapper";
import { tmdbDetail, tmdbListItem } from "./fixtures";

describe("toMovieSummary", () => {
  it("maps TMDB fields to camelCase and derives the year", () => {
    expect(toMovieSummary(tmdbListItem({ id: 1, release_date: "2010-07-16" }))).toMatchObject({
      id: 1,
      releaseDate: "2010-07-16",
      year: 2010,
      posterPath: "/poster.jpg",
    });
  });

  it("normalizes empty release dates and missing posters to null", () => {
    const movie = toMovieSummary(tmdbListItem({ release_date: "", poster_path: null }));
    expect(movie.releaseDate).toBeNull();
    expect(movie.year).toBeNull();
    expect(movie.posterPath).toBeNull();
  });

  it("rounds the vote average to one decimal", () => {
    expect(toMovieSummary(tmdbListItem({ vote_average: 8.3456 })).voteAverage).toBe(8.3);
  });
});

describe("toPaged", () => {
  it("clamps totalPages to TMDB's 500-page limit", () => {
    const paged = toPaged({ page: 1, results: [], total_pages: 42_000, total_results: 840_000 });
    expect(paged.totalPages).toBe(500);
    expect(paged.totalResults).toBe(840_000);
  });
});

describe("pickTrailer", () => {
  const video = (overrides: object) => ({
    key: "k",
    name: "n",
    site: "YouTube",
    type: "Trailer",
    official: false,
    published_at: "2020-01-01",
    ...overrides,
  });

  it("prefers official trailers, then trailers, then teasers", () => {
    const picked = pickTrailer([
      video({ key: "teaser", type: "Teaser", official: true }),
      video({ key: "unofficial" }),
      video({ key: "official", official: true }),
    ]);
    expect(picked?.key).toBe("official");
  });

  it("picks the newest within the same rank", () => {
    const picked = pickTrailer([
      video({ key: "old", published_at: "2019-01-01" }),
      video({ key: "new", published_at: "2021-01-01" }),
    ]);
    expect(picked?.key).toBe("new");
  });

  it("ignores non-YouTube videos and featurettes", () => {
    expect(pickTrailer([video({ site: "Vimeo" }), video({ type: "Featurette" })])).toBeNull();
    expect(pickTrailer(undefined)).toBeNull();
  });
});

describe("toMovieDetail", () => {
  it("orders cast by billing, limits it, and extracts directors", () => {
    const detail = toMovieDetail(tmdbDetail());
    expect(detail.cast.map((c) => c.name)).toEqual(["Lead", "Support"]);
    expect(detail.directors).toEqual([{ id: 9, name: "Director Person", job: "Director" }]);
    expect(detail.trailer?.key).toBe("trailer-key");
    expect(detail).not.toHaveProperty("genreIds");
    expect(detail.community).toEqual({ average: null, count: 0 });
  });
});
