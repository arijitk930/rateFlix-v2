import type {
  DiscoverQuery,
  Genre,
  MovieDetail,
  MovieListKind,
  MovieSummary,
  Paged,
  SearchQuery,
  TrailerCard,
} from "@rateflix/shared";
import { cached, TTL } from "../../lib/cache";
import { tmdbGet } from "../../lib/tmdb/client";
import type {
  TmdbGenre,
  TmdbMovieDetail,
  TmdbMovieListItem,
  TmdbPaged,
} from "../../lib/tmdb/types";
import { toMovieDetail, toPaged } from "./movies.mapper";

type MoviePage = Paged<MovieSummary>;
type ListPage = TmdbPaged<TmdbMovieListItem>;

/** The complete set of TMDB endpoints this API is allowed to call. */
const LIST_PATHS: Record<MovieListKind, string> = {
  popular: "/movie/popular",
  top_rated: "/movie/top_rated",
  upcoming: "/movie/upcoming",
  trending: "/trending/movie/day",
};

export function getMovieList(kind: MovieListKind, page: number): Promise<MoviePage> {
  return cached(`list:${kind}:${page}`, TTL.hours(1), async () =>
    toPaged(await tmdbGet<ListPage>(LIST_PATHS[kind], { page })),
  );
}

/** Details, credits and videos in a single TMDB round-trip. */
export function getMovie(id: number): Promise<MovieDetail> {
  return cached(`movie:${id}`, TTL.hours(6), async () =>
    toMovieDetail(
      await tmdbGet<TmdbMovieDetail>(`/movie/${id}`, { append_to_response: "credits,videos" }),
    ),
  );
}

/** TMDB's "people who liked this also liked" list for one movie (first page). */
export function getSimilarMovies(id: number): Promise<MoviePage> {
  return cached(`recommendations:${id}`, TTL.hours(12), async () =>
    toPaged(await tmdbGet<ListPage>(`/movie/${id}/recommendations`, { page: 1 })),
  );
}

export function searchMovies({ q, page }: SearchQuery): Promise<MoviePage> {
  const query = q.toLowerCase();
  return cached(`search:${query}:${page}`, TTL.minutes(15), async () =>
    toPaged(await tmdbGet<ListPage>("/search/movie", { query, page, include_adult: false })),
  );
}

/** Our sort options mapped to TMDB discover params. */
function discoverSortParams(sort: DiscoverQuery["sort"]) {
  switch (sort) {
    case "rating":
      // Without a vote floor, "top rated" fills up with 10/10 films that have 2 votes.
      return { sort_by: "vote_average.desc", "vote_count.gte": 1000 };
    case "latest":
      // Released films only, otherwise the list is flooded with announced titles.
      return {
        sort_by: "primary_release_date.desc",
        "primary_release_date.lte": new Date().toISOString().slice(0, 10),
        "vote_count.gte": 20,
      };
    case "popularity":
    default:
      return { sort_by: "popularity.desc" };
  }
}

export function discoverMovies({ genre, year, sort, page }: DiscoverQuery): Promise<MoviePage> {
  const key = `discover:${genre ?? ""}:${year ?? ""}:${sort}:${page}`;
  return cached(key, TTL.hours(1), async () =>
    toPaged(
      await tmdbGet<ListPage>("/discover/movie", {
        ...discoverSortParams(sort),
        with_genres: genre,
        primary_release_year: year,
        include_adult: false,
        include_video: false,
        page,
      }),
    ),
  );
}

export interface DiscoverCriteria {
  genreIds: number[];
  /** true: films in every genre (AND); false: in any of them (OR). */
  matchAllGenres: boolean;
  yearFrom: number | null;
  yearTo: number | null;
  sort: DiscoverQuery["sort"];
}

/** Discover with several genres and a year range (used by natural-language search). */
export function discoverByCriteria(criteria: DiscoverCriteria): Promise<MoviePage> {
  const { genreIds, matchAllGenres, yearFrom, yearTo, sort } = criteria;
  const genres = [...genreIds].sort((a, b) => a - b).join(matchAllGenres ? "," : "|");
  const key = `discover-criteria:${genres}:${yearFrom ?? ""}:${yearTo ?? ""}:${sort}`;
  return cached(key, TTL.hours(1), async () => {
    const sortParams = discoverSortParams(sort);
    return toPaged(
      await tmdbGet<ListPage>("/discover/movie", {
        ...sortParams,
        with_genres: genres || undefined,
        "primary_release_date.gte": yearFrom ? `${yearFrom}-01-01` : undefined,
        // "latest" already caps at today; otherwise cap at the end of yearTo.
        ...(yearTo && { "primary_release_date.lte": `${yearTo}-12-31` }),
        // Popular-but-tiny films make poor picks; ask for some audience.
        "vote_count.gte": "vote_count.gte" in sortParams ? sortParams["vote_count.gte"] : 50,
        include_adult: false,
        include_video: false,
        page: 1,
      }),
    );
  });
}

export function getGenres(): Promise<Genre[]> {
  return cached("genres", TTL.hours(24), async () => {
    const res = await tmdbGet<{ genres: TmdbGenre[] }>("/genre/movie/list");
    return res.genres;
  });
}

const TRAILER_CANDIDATES = 12;
const TRAILER_LIMIT = 8;

/**
 * Trailers for today's trending movies. Built server-side (and cached) so the
 * client makes one request instead of 1 + N. Reuses the cached trending list
 * and movie details, which visitors are likely to open next anyway.
 */
export function getTrendingTrailers(): Promise<TrailerCard[]> {
  return cached("trailers:trending", TTL.hours(1), async () => {
    const trending = await getMovieList("trending", 1);
    const candidates = trending.results.slice(0, TRAILER_CANDIDATES);
    const details = await Promise.allSettled(candidates.map((m) => getMovie(m.id)));

    const cards: TrailerCard[] = [];
    for (const result of details) {
      if (result.status !== "fulfilled") continue;
      const { id, title, backdropPath, trailer } = result.value;
      if (!trailer) continue;
      cards.push({ movieId: id, title, backdropPath, trailer });
      if (cards.length === TRAILER_LIMIT) break;
    }
    return cards;
  });
}
