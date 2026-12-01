import type { CrewMember, MovieDetail, MovieSummary, Paged, Trailer } from "@rateflix/shared";
import type {
  TmdbMovieDetail,
  TmdbMovieListItem,
  TmdbPaged,
  TmdbVideo,
} from "../../lib/tmdb/types";

/** TMDB never serves pages past 500, even when total_pages says otherwise. */
export const TMDB_MAX_PAGE = 500;

function yearOf(date: string | undefined | null): number | null {
  if (!date) return null;
  const year = Number(date.slice(0, 4));
  return Number.isFinite(year) && year > 0 ? year : null;
}

export function toMovieSummary(m: TmdbMovieListItem): MovieSummary {
  return {
    id: m.id,
    title: m.title,
    overview: m.overview ?? "",
    posterPath: m.poster_path ?? null,
    backdropPath: m.backdrop_path ?? null,
    releaseDate: m.release_date || null,
    year: yearOf(m.release_date),
    voteAverage: Math.round((m.vote_average ?? 0) * 10) / 10,
    voteCount: m.vote_count ?? 0,
    genreIds: m.genre_ids ?? [],
  };
}

export function toPaged(res: TmdbPaged<TmdbMovieListItem>): Paged<MovieSummary> {
  return {
    page: res.page,
    totalPages: Math.min(res.total_pages, TMDB_MAX_PAGE),
    totalResults: res.total_results,
    results: res.results.map(toMovieSummary),
  };
}

function trailerRank(v: TmdbVideo): number {
  if (v.type === "Trailer") return v.official ? 0 : 1;
  if (v.type === "Teaser") return 2;
  return 3;
}

/**
 * Pick the best YouTube trailer: official trailers first, then any trailer,
 * then teasers; newest first within each group.
 */
export function pickTrailer(videos: TmdbVideo[] | undefined): Trailer | null {
  const best = (videos ?? [])
    .filter((v) => v.site === "YouTube" && v.key && trailerRank(v) < 3)
    .sort(
      (a, b) =>
        trailerRank(a) - trailerRank(b) ||
        (b.published_at ?? "").localeCompare(a.published_at ?? ""),
    )[0];
  return best ? { key: best.key, name: best.name, site: "YouTube" } : null;
}

export function toMovieDetail(m: TmdbMovieDetail): MovieDetail {
  const { genreIds: _genreIds, ...summary } = toMovieSummary(m);
  const directors: CrewMember[] = (m.credits?.crew ?? [])
    .filter((c) => c.job === "Director")
    .map((c) => ({ id: c.id, name: c.name, job: c.job }));

  return {
    ...summary,
    tagline: m.tagline || null,
    runtime: m.runtime || null,
    genres: m.genres ?? [],
    status: m.status || null,
    originalLanguage: m.original_language || null,
    cast: [...(m.credits?.cast ?? [])]
      .sort((a, b) => a.order - b.order)
      .slice(0, 15)
      .map((c) => ({
        id: c.id,
        name: c.name,
        character: c.character,
        profilePath: c.profile_path,
      })),
    directors,
    trailer: pickTrailer(m.videos?.results),
    // Filled in from our own ratings table once the social domain lands (phase 4).
    community: { average: null, count: 0 },
  };
}
