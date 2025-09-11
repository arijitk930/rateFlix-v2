import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchMovies(query) {
  if (!query || query.length < 2) return [];

  const res = await fetch(
    `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(
      query
    )}`
  );

  if (!res.ok) throw new Error("Faild to fetch movies");

  const data = await res.json();
  return data.results || [];
}

export function useSearchMovies(query) {
  const {
    data: movies,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["movies", query],
    queryFn: () => fetchMovies(query),
    enabled: !!query && query.length >= 2,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  return { movies, isLoading, error };
}
