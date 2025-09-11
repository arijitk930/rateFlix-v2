import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchMovieVideos(id) {
  const res = await fetch(`${BASE_URL}/movie/${id}/videos?api_key=${API_KEY}`);
  if (!res.ok) throw new Error("Failed to fetch movie videos");
  return res.json();
}

export function useMovieVideos(id) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["movie", id, "videos"],
    queryFn: () => fetchMovieVideos(id),
    staleTime: 1000 * 60 * 5,
  });
  return { data, isLoading, error };
}
