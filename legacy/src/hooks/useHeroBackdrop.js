import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchHeroBackdrop() {
  const res = await fetch(`${BASE_URL}/trending/movie/day?api_key=${API_KEY}`);
  if (!res.ok) throw new Error("Failed to fetch trending for hero");
  const data = await res.json();
  const withBackdrop = (data.results || []).find((m) => m.backdrop_path);
  if (!withBackdrop) return null;
  return {
    id: withBackdrop.id,
    title: withBackdrop.title,
    backdrop_path: withBackdrop.backdrop_path,
    overview: withBackdrop.overview,
    vote_average: withBackdrop.vote_average,
    release_date: withBackdrop.release_date,
  };
}

export function useHeroBackdrop() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["heroBackdrop"],
    queryFn: fetchHeroBackdrop,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
  return { hero: data, isLoading, error };
}
