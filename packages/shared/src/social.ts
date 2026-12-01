import { z } from "zod";
import type { CommunityScore, MovieSummary } from "./movie";

// ───────────────────────────── Building blocks ─────────────────────────────

/** Minimal movie info stored locally; enough to render a card. */
export interface MovieSnapshot {
  id: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  year: number | null;
}

export interface UserSummary {
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export const CursorQuerySchema = z.object({
  cursor: z.string().max(500).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type CursorQuery = z.infer<typeof CursorQuerySchema>;

// ───────────────────────────────── Ratings ─────────────────────────────────

/** "YYYY-MM-DD", not in the future. */
export const WatchedOnSchema = z.iso
  .date("Use YYYY-MM-DD")
  .refine((value) => value <= new Date().toISOString().slice(0, 10), "Can't be in the future");

export const RateMovieSchema = z.object({
  score: z.number().int().min(1).max(10),
  watchedOn: WatchedOnSchema.nullable().optional(),
});
export type RateMovieInput = z.input<typeof RateMovieSchema>;

export interface MyRating {
  score: number;
  watchedOn: string | null;
  updatedAt: string;
}

export interface RateMovieResponse {
  rating: MyRating;
  community: CommunityScore;
}

/** A rating in someone's diary (profile page). */
export interface RatingEntry {
  score: number;
  watchedOn: string | null;
  updatedAt: string;
  movie: MovieSnapshot;
}

// ───────────────────────────────── Reviews ─────────────────────────────────

export const ReviewBodySchema = z
  .string()
  .trim()
  .min(10, "Write at least a sentence (10+ characters)")
  .max(5000, "Keep it under 5,000 characters");

export const CreateReviewSchema = z.object({
  body: ReviewBodySchema,
  hasSpoilers: z.boolean().default(false),
});
export type CreateReviewInput = z.input<typeof CreateReviewSchema>;

export const UpdateReviewSchema = CreateReviewSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Nothing to update",
);
export type UpdateReviewInput = z.input<typeof UpdateReviewSchema>;

export const REVIEW_SORTS = ["recent", "top"] as const;
export const ReviewListQuerySchema = CursorQuerySchema.extend({
  sort: z.enum(REVIEW_SORTS).default("recent"),
});

export const ReviewIdParamSchema = z.object({ id: z.uuid() });

export interface Review {
  id: string;
  body: string;
  hasSpoilers: boolean;
  likeCount: number;
  /** Whether the signed-in viewer liked it (false when signed out). */
  likedByMe: boolean;
  createdAt: string;
  updatedAt: string;
  author: UserSummary;
  /** The author's own rating of the movie, if they rated it. */
  authorRating: number | null;
  movie: MovieSnapshot;
}

// ─────────────────────────────── My movie state ───────────────────────────────

/** Everything about one movie that is specific to the signed-in user. */
export interface MyMovieState {
  rating: MyRating | null;
  inWatchlist: boolean;
  review: Review | null;
}

export const MovieIdsQuerySchema = z.object({
  ids: z
    .string()
    .transform((value) => value.split(",").filter(Boolean).map(Number))
    .pipe(z.array(z.number().int().positive()).min(1).max(100)),
});

/** Compact per-movie state for badges on cards: { [movieId]: { score, inWatchlist } }. */
export type MyMovieBadges = Record<string, { score: number | null; inWatchlist: boolean }>;

// ──────────────────────────────── Watchlist ────────────────────────────────

export interface WatchlistItem {
  addedAt: string;
  movie: MovieSnapshot;
}

// ────────────────────────────────── Feed ──────────────────────────────────

export type FeedItem =
  | { type: "rating"; at: string; user: UserSummary; movie: MovieSnapshot; score: number }
  | { type: "review"; at: string; user: UserSummary; movie: MovieSnapshot; review: Review };

// ──────────────────────────────── Profile extras ────────────────────────────────

export interface FollowUser extends UserSummary {
  followedAt: string;
}

export interface UserStats {
  /** Count of ratings per score, 1–10 (always 10 entries). */
  distribution: { score: number; count: number }[];
  topGenres: { id: number; name: string; count: number }[];
  /** Ratings per month for the last 12 months, oldest first ("YYYY-MM"). */
  perMonth: { month: string; count: number }[];
  averageScore: number | null;
}

// ─────────────────────────────── Recommendations ───────────────────────────────

export interface Recommendations {
  /** Movies the picks are based on (your top-rated); empty means "trending" fallback. */
  basedOn: MovieSnapshot[];
  results: MovieSummary[];
}

// ─────────────────────────────── v2 import ───────────────────────────────

/** Data from the old localStorage app (rf_watchlist / rf_user_ratings). */
export const ImportLocalSchema = z.object({
  watchlist: z.array(z.number().int().positive()).max(500).default([]),
  ratings: z
    .array(
      z.object({ movieId: z.number().int().positive(), score: z.number().int().min(1).max(10) }),
    )
    .max(500)
    .default([]),
});
export type ImportLocalInput = z.input<typeof ImportLocalSchema>;

export interface ImportLocalResult {
  watchlist: { imported: number; skipped: number };
  ratings: { imported: number; skipped: number };
}
