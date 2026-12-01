import { z } from "zod";
import { PageParamSchema } from "./common";

export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export const GenreSchema = z.object({
  id: z.number().int(),
  name: z.string(),
});
export type Genre = z.infer<typeof GenreSchema>;

/** Compact movie shape used in cards, rows, search results and lists. */
export const MovieSummarySchema = z.object({
  id: z.number().int(),
  title: z.string(),
  overview: z.string(),
  posterPath: z.string().nullable(),
  backdropPath: z.string().nullable(),
  releaseDate: z.string().nullable(),
  year: z.number().int().nullable(),
  voteAverage: z.number(),
  voteCount: z.number().int(),
  genreIds: z.array(z.number().int()),
});
export type MovieSummary = z.infer<typeof MovieSummarySchema>;

export const CastMemberSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  character: z.string(),
  profilePath: z.string().nullable(),
});
export type CastMember = z.infer<typeof CastMemberSchema>;

export const CrewMemberSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  job: z.string(),
});
export type CrewMember = z.infer<typeof CrewMemberSchema>;

export const TrailerSchema = z.object({
  key: z.string(),
  name: z.string(),
  site: z.literal("YouTube"),
});
export type Trailer = z.infer<typeof TrailerSchema>;

/** RateFlix community score, computed from our own ratings table. */
export const CommunityScoreSchema = z.object({
  average: z.number().nullable(),
  count: z.number().int(),
});
export type CommunityScore = z.infer<typeof CommunityScoreSchema>;

export const MovieDetailSchema = MovieSummarySchema.omit({ genreIds: true }).extend({
  tagline: z.string().nullable(),
  runtime: z.number().int().nullable(),
  genres: z.array(GenreSchema),
  status: z.string().nullable(),
  originalLanguage: z.string().nullable(),
  cast: z.array(CastMemberSchema),
  directors: z.array(CrewMemberSchema),
  trailer: TrailerSchema.nullable(),
  community: CommunityScoreSchema,
});
export type MovieDetail = z.infer<typeof MovieDetailSchema>;

/** Trailer card for the "Trailers Spotlight" section. */
export const TrailerCardSchema = z.object({
  movieId: z.number().int(),
  title: z.string(),
  backdropPath: z.string().nullable(),
  trailer: TrailerSchema,
});
export type TrailerCard = z.infer<typeof TrailerCardSchema>;

// ---------- Request schemas ----------

export const MOVIE_LIST_KINDS = ["popular", "top_rated", "upcoming", "trending"] as const;
export const MovieListKindSchema = z.enum(MOVIE_LIST_KINDS);
export type MovieListKind = z.infer<typeof MovieListKindSchema>;

export const MovieIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const ListQuerySchema = z.object({
  page: PageParamSchema,
});

export const SearchQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required").max(100),
  page: PageParamSchema,
});
export type SearchQuery = z.infer<typeof SearchQuerySchema>;

export const DISCOVER_SORTS = ["popularity", "rating", "latest"] as const;
export const DiscoverSortSchema = z.enum(DISCOVER_SORTS);
export type DiscoverSort = z.infer<typeof DiscoverSortSchema>;

export const DiscoverQuerySchema = z.object({
  genre: z.coerce.number().int().positive().optional(),
  year: z.coerce.number().int().min(1874).max(2100).optional(),
  sort: DiscoverSortSchema.default("popularity"),
  page: PageParamSchema,
});
export type DiscoverQuery = z.infer<typeof DiscoverQuerySchema>;

// ---------- Helpers ----------

export type PosterSize = "w92" | "w154" | "w185" | "w342" | "w500" | "w780" | "original";
export type BackdropSize = "w300" | "w780" | "w1280" | "original";

export function tmdbImage(path: string | null | undefined, size: PosterSize | BackdropSize) {
  return path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;
}
