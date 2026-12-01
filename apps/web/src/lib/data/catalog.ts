import "server-only";
import type {
  CursorPage,
  DiscoverSort,
  Genre,
  MovieDetail,
  MovieListKind,
  MovieSummary,
  Paged,
  PublicProfile,
  RatingEntry,
  Review,
  TrailerCard,
  UserStats,
} from "@rateflix/shared";
import { cacheLife, cacheTag } from "next/cache";
import { apiGet, apiGetOrNull } from "../api/server";

/*
 * Public, user-independent data. Each function is cached by Next (Cache
 * Components), so pages prerender into a static shell and revalidate in the
 * background. Personal data never goes through here; it's fetched in the
 * browser with the user's cookies.
 */

export async function getMovieList(kind: MovieListKind, page = 1) {
  "use cache";
  cacheLife("hours");
  cacheTag(`list:${kind}`);
  return apiGet<Paged<MovieSummary>>(`/movies/lists/${kind}?page=${page}`);
}

export async function getMovie(id: number) {
  "use cache";
  // Short: the community score changes as people rate.
  cacheLife("minutes");
  cacheTag(`movie:${id}`);
  return apiGetOrNull<MovieDetail>(`/movies/${id}`);
}

export async function getTrailers() {
  "use cache";
  cacheLife("hours");
  return apiGet<TrailerCard[]>("/movies/trailers");
}

export async function getGenres() {
  "use cache";
  cacheLife("days");
  return apiGet<Genre[]>("/genres");
}

export async function searchMovies(q: string, page = 1) {
  "use cache";
  cacheLife("minutes");
  return apiGet<Paged<MovieSummary>>(`/search?q=${encodeURIComponent(q)}&page=${page}`);
}

export async function discoverMovies(params: {
  genre?: number | null;
  year?: number | null;
  sort: DiscoverSort;
  page?: number;
}) {
  "use cache";
  cacheLife("hours");
  const query = new URLSearchParams({ sort: params.sort, page: String(params.page ?? 1) });
  if (params.genre) query.set("genre", String(params.genre));
  if (params.year) query.set("year", String(params.year));
  return apiGet<Paged<MovieSummary>>(`/discover?${query}`);
}

export async function getRecentReviews(limit = 8) {
  "use cache";
  cacheLife("minutes");
  return apiGet<CursorPage<Review>>(`/reviews/recent?limit=${limit}`);
}

export async function getMovieReviews(id: number, sort: "recent" | "top" = "top") {
  "use cache";
  cacheLife("minutes");
  cacheTag(`movie:${id}`);
  return apiGet<CursorPage<Review>>(`/movies/${id}/reviews?sort=${sort}&limit=10`);
}

/** Anonymous view of a profile (isFollowing/isMe are false). */
export async function getProfile(username: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`user:${username}`);
  return apiGetOrNull<PublicProfile>(`/users/${encodeURIComponent(username)}`);
}

export async function getUserStats(username: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`user:${username}`);
  return apiGet<UserStats>(`/users/${encodeURIComponent(username)}/stats`);
}

export async function getUserRatings(username: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`user:${username}`);
  return apiGet<CursorPage<RatingEntry>>(`/users/${encodeURIComponent(username)}/ratings?limit=24`);
}

export async function getUserReviews(username: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`user:${username}`);
  return apiGet<CursorPage<Review>>(`/users/${encodeURIComponent(username)}/reviews?limit=10`);
}
