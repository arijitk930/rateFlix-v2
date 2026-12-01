import type { TmdbMovieDetail, TmdbMovieListItem, TmdbPaged } from "../src/lib/tmdb/types";

export function tmdbListItem(overrides: Partial<TmdbMovieListItem> = {}): TmdbMovieListItem {
  return {
    id: 27205,
    title: "Inception",
    overview: "A thief who steals corporate secrets…",
    poster_path: "/poster.jpg",
    backdrop_path: "/backdrop.jpg",
    release_date: "2010-07-16",
    vote_average: 8.4,
    vote_count: 37_000,
    genre_ids: [28, 878],
    ...overrides,
  };
}

export function tmdbPage(
  results: TmdbMovieListItem[] = [tmdbListItem()],
  overrides: Partial<TmdbPaged<TmdbMovieListItem>> = {},
): TmdbPaged<TmdbMovieListItem> {
  return { page: 1, results, total_pages: 3, total_results: results.length, ...overrides };
}

export function tmdbDetail(overrides: Partial<TmdbMovieDetail> = {}): TmdbMovieDetail {
  const { genre_ids: _genreIds, ...base } = tmdbListItem();
  return {
    ...base,
    tagline: "Your mind is the scene of the crime.",
    runtime: 148,
    status: "Released",
    original_language: "en",
    genres: [{ id: 28, name: "Action" }],
    credits: {
      cast: [
        { id: 2, name: "Support", character: "B", profile_path: null, order: 1 },
        { id: 1, name: "Lead", character: "A", profile_path: "/lead.jpg", order: 0 },
      ],
      crew: [
        { id: 9, name: "Director Person", job: "Director" },
        { id: 10, name: "Composer Person", job: "Original Music Composer" },
      ],
    },
    videos: {
      results: [
        {
          key: "trailer-key",
          name: "Official Trailer",
          site: "YouTube",
          type: "Trailer",
          official: true,
        },
      ],
    },
    ...overrides,
  };
}
