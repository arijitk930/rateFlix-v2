import "server-only";
import { API_URL } from "../env";
import { ApiRequestError } from "./errors";

/**
 * Fetch from the Express API on the server. Public data only — callers wrap
 * this in "use cache" functions (see lib/data). Never forwards cookies, so a
 * cached result can't leak one user's data to another.
 */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw await ApiRequestError.fromResponse(res);
  return (await res.json()) as T;
}

/** Like apiGet, but resolves to null on 404 (for notFound() pages). */
export async function apiGetOrNull<T>(path: string): Promise<T | null> {
  try {
    return await apiGet<T>(path);
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) return null;
    throw err;
  }
}
