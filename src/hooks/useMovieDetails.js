import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchMovieDetails(id) {
  const res = await fetch(`${BASE_URL}/movie/${id}?api_key=${API_KEY}`);

  if (!res.ok) throw new Error("Failed to fetch the movie details...");

  const data = await res.json();
  console.log(data);
  return data;
}

export function useMovieDetails(id) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["movie", id],
    queryFn: () => fetchMovieDetails(id),
    staleTime: 1000 * 60 * 5,
  });

  return { data, isLoading, error };
}
