import "server-only";
import { API_URL } from "../env";
import { ApiRequestError } from "./errors";

const RETRY_DELAYS_MS = [250, 750];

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
 * Retries twice on connection errors only (never on HTTP errors), so a brief
 * API restart or cold start doesn't turn into an error page.
 */
export async function apiGet<T>(path: string): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    let res: Response;
    try {
      res = await fetch(`${API_URL}/api${path}`, { headers: { Accept: "application/json" } });
    } catch (err) {
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !isConnectionError(err)) throw err;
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
