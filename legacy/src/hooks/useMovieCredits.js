import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchMovieCredits(id) {
  const res = await fetch(`${BASE_URL}/movie/${id}/credits?api_key=${API_KEY}`);
  if (!res.ok) throw new Error("Failed to fetch movie credits");
  return res.json();
}

export function useMovieCredits(id) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["movie", id, "credits"],
    queryFn: () => fetchMovieCredits(id),
    staleTime: 1000 * 60 * 5,
  });
  return { data, isLoading, error };
}
