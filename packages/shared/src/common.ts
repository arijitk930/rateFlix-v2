import { z } from "zod";

/** Every error response from the API has this shape. */
export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

/** Page-number pagination (mirrors TMDB lists). */
export const pagedSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    page: z.number().int(),
    totalPages: z.number().int(),
    totalResults: z.number().int(),
    results: z.array(item),
  });
export type Paged<T> = {
  page: number;
  totalPages: number;
  totalResults: number;
  results: T[];
};

/** Cursor pagination (used for our own DB-backed lists: reviews, feed, ratings). */
export type CursorPage<T> = {
  items: T[];
  nextCursor: string | null;
};

/** Query-string page param: "2" -> 2, clamped to TMDB's limit of 500. */
export const PageParamSchema = z.coerce.number().int().min(1).max(500).default(1);
