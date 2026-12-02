import { z } from "zod";
import type { DiscoverSort, Genre, MovieSummary } from "./movie";

// ───────────────────────────── Review summary ─────────────────────────────

export const AI_SUMMARY_MIN_REVIEWS = 3;

export type AiSummaryResponse =
  | {
      status: "ready";
      summary: string;
      praised: string[];
      criticized: string[];
      basedOn: number;
      generatedAt: string;
    }
  | { status: "not_enough_reviews"; reviewCount: number; needed: number }
  | { status: "unavailable" };

// ───────────────────────────── Natural-language discover ─────────────────────────────

export const AiDiscoverSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, "Describe what you're in the mood for")
    .max(300, "Keep it under 300 characters"),
});
export type AiDiscoverInput = z.input<typeof AiDiscoverSchema>;

export interface AiDiscoverResponse {
  interpretation: {
    /** Short human summary of how the request was understood. */
    label: string;
    genres: Genre[];
    yearFrom: number | null;
    yearTo: number | null;
    sort: DiscoverSort;
    similarTo: { id: number; title: string } | null;
  };
  results: MovieSummary[];
}

// ───────────────────────────── Spoiler check ─────────────────────────────

export const SpoilerCheckSchema = z.object({
  movieId: z.number().int().positive(),
  body: z.string().trim().min(40, "Write a little more first").max(5000),
});
export type SpoilerCheckInput = z.input<typeof SpoilerCheckSchema>;

export interface SpoilerCheckResponse {
  hasSpoilers: boolean;
  /** One short sentence explaining the verdict, itself spoiler-free. */
  reason: string;
}
