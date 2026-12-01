import { useQuery } from "@tanstack/react-query";
import { API_KEY, BASE_URL } from "../App";

async function fetchTrendingIds() {
  const res = await fetch(`${BASE_URL}/trending/movie/day?api_key=${API_KEY}`);
  if (!res.ok) throw new Error("Failed to fetch trending movies");
  const data = await res.json();
  return (data.results ?? []).slice(0, 8).map((m) => m.id);
}

async function fetchVideosForId(id) {
  const res = await fetch(`${BASE_URL}/movie/${id}/videos?api_key=${API_KEY}`);
  if (!res.ok) return { id, key: null, title: null, poster: null };
  const data = await res.json();
  const trailer = (data.results || []).find(
    (v) => v.site === "YouTube" && v.type === "Trailer"
  );
  return trailer ? trailer.key : null;
}

async function fetchDailyTrailers() {
  const ids = await fetchTrendingIds();
  const keys = await Promise.all(ids.map((id) => fetchVideosForId(id)));
  // Pair back ids and keys
  return ids.map((id, idx) => ({ id, key: keys[idx] })).filter((t) => t.key);
}

export function useDailyTrailers() {
  const {
    data = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["dailyTrailers"],
    queryFn: fetchDailyTrailers,
    staleTime: 1000 * 60 * 60, // 1h
  });
  return { trailers: data, isLoading, error };
}
