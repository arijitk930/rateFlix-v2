"use client";

import type { AiDiscoverResponse, AiSummaryResponse, SpoilerCheckResponse } from "@rateflix/shared";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";

export function useAiSummary(movieId: number) {
  return useQuery({
    queryKey: ["ai", "summary", movieId],
    queryFn: async () => (await api.get<AiSummaryResponse>(`/movies/${movieId}/ai-summary`)).data,
    staleTime: 10 * 60_000,
    retry: false,
  });
}

/** Natural-language search. Keyed by the request, so going back is instant. */
export function useAiDiscover(prompt: string) {
  return useQuery({
    queryKey: ["ai", "discover", prompt.trim().toLowerCase()],
    queryFn: async () => (await api.post<AiDiscoverResponse>("/ai/discover", { prompt })).data,
    enabled: prompt.trim().length >= 3,
    staleTime: 30 * 60_000,
    retry: false,
  });
}

/** Advisory spoiler check for a review draft (only runs when enabled). */
export function useSpoilerCheck(movieId: number, body: string, enabled: boolean) {
  return useQuery({
    queryKey: ["ai", "spoilers", movieId, body],
    queryFn: async () =>
      (await api.post<SpoilerCheckResponse>("/ai/spoiler-check", { movieId, body })).data,
    enabled,
    staleTime: Infinity,
    retry: false,
  });
}
