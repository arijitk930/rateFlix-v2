"use server";

import { USERNAME_PATTERN } from "@rateflix/shared";
import { updateTag } from "next/cache";

/*
 * Cache invalidation after the browser writes to the API. These only expire
 * cached public data (never read or write user data), so the worst a caller
 * can do is make us refetch. Inputs are still validated.
 */

export async function refreshMovieCache(movieId: number) {
  if (!Number.isInteger(movieId) || movieId <= 0) return;
  updateTag(`movie:${movieId}`);
}

export async function refreshUserCache(username: string) {
  if (!USERNAME_PATTERN.test(username)) return;
  updateTag(`user:${username}`);
}
