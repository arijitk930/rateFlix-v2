import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchMovies(endpoint) {
  const res = await fetch(`${BASE_URL}/movie/${endpoint}?api_key=${API_KEY}`);

  if (!res.ok) throw new Error("Failed to fetch movies");

  const data = await res.json();

  return data.results;
}

export function useMovies(endpoint) {
  const {
    data: movies,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["movies", endpoint],
    queryFn: () => fetchMovies(endpoint),
    staleTime: 1000 * 60 * 5,
  });

  return { movies, isLoading, error };
}
