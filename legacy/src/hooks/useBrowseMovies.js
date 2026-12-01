import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchGenres() {
  const res = await fetch(`${BASE_URL}/genre/movie/list?api_key=${API_KEY}`);
  if (!res.ok) throw new Error("Failed to fetch genres");
  const data = await res.json();
  return data.genres ?? [];
}

async function fetchMoviesBrowse({ query, genreId, year, page }) {
  // Allow short titles like "F1" by fetching when length >= 2
  if (query && query.length >= 2) {
    const url = `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(
      query
    )}&page=${page}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch search results");
    const data = await res.json();
    return data.results ?? [];
  }

  const params = new URLSearchParams();
  params.set("api_key", API_KEY);
  params.set("page", String(page));
  if (genreId) params.set("with_genres", String(genreId));
  if (year) params.set("primary_release_year", String(year));

  const url = `${BASE_URL}/discover/movie?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch movies");
  const data = await res.json();
  return data.results ?? [];
}

export function useGenres() {
  const {
    data: genres = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["genres"],
    queryFn: fetchGenres,
    staleTime: 1000 * 60 * 60,
  });
  return { genres, isLoading, error };
}

export function useBrowseMovies({ query, genreId, year, page }) {
  const {
    data: movies = [],
    isLoading,
    error,
    isFetching,
  } = useQuery({
    queryKey: ["browse", query, genreId, year, page],
    queryFn: () => fetchMoviesBrowse({ query, genreId, year, page }),
    keepPreviousData: true,
  });

  return { movies, isLoading, error, isFetching };
}
