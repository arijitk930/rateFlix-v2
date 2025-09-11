import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchRecommendations(seedMovieId) {
  if (!seedMovieId) return [];
  const res = await fetch(
    `${BASE_URL}/movie/${seedMovieId}/recommendations?api_key=${API_KEY}`
  );
  if (!res.ok) throw new Error("Failed to fetch recommendations");
  const data = await res.json();
  return data.results ?? [];
}

export function useRecommendations(seedMovieId) {
  const {
    data: recommendations = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["recommendations", seedMovieId],
    queryFn: () => fetchRecommendations(seedMovieId),
    enabled: Boolean(seedMovieId),
    staleTime: 1000 * 60 * 60,
  });

  return { recommendations, isLoading, error };
}
