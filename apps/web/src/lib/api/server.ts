import "server-only";
import { API_URL } from "../env";
import { ApiRequestError } from "./errors";

const RETRY_DELAYS_MS = [250, 750];
// A free-tier host can take up to a minute to wake from sleep; bound each attempt
// so a hung request fails instead of waiting indefinitely.
const REQUEST_TIMEOUT_MS = 45_000;
const GATEWAY_STATUSES = new Set([502, 503, 504]);

/** Connection-level failures (API restarting, waking up): worth a quick retry. */
function isConnectionError(err: unknown) {
  const cause = (err as { cause?: { code?: string; errors?: { code?: string }[] } })?.cause;
  const codes = [cause?.code, ...(cause?.errors?.map((e) => e.code) ?? [])];
  return codes.some((code) => code === "ECONNREFUSED" || code === "ECONNRESET");
}

/**
 * Fetch from the Express API on the server. Public data only — callers wrap
 * this in "use cache" functions (see lib/data). Never forwards cookies, so a
 * cached result can't leak one user's data to another.
 *
 * Retries twice on connection errors and gateway errors (502/503/504, which a
 * host's proxy returns while the API wakes up), never on other HTTP errors, so
 * a brief API restart or cold start doesn't turn into an error page.
 */
export async function apiGet<T>(path: string): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    const delay = RETRY_DELAYS_MS[attempt];
    let res: Response;
    try {
      res = await fetch(`${API_URL}/api${path}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      if (delay === undefined || !isConnectionError(err)) throw err;
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }
    if (GATEWAY_STATUSES.has(res.status) && delay !== undefined) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }
    if (!res.ok) throw await ApiRequestError.fromResponse(res);
    return (await res.json()) as T;
  }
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
