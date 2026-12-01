import { LRUCache } from "lru-cache";

/**
 * Small in-process cache for upstream (TMDB) responses.
 *
 * - Entries expire after a per-call TTL.
 * - Concurrent calls for the same key share one in-flight promise, so a burst
 *   of identical requests only hits TMDB once.
 * - Failures are never cached.
 *
 * Swappable for Redis later without touching callers.
 */
const store = new LRUCache<string, object>({ max: 2_000 });
const inFlight = new Map<string, Promise<unknown>>();

export const TTL = {
  minutes: (n: number) => n * 60_000,
  hours: (n: number) => n * 3_600_000,
} as const;

export async function cached<T extends object>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
): Promise<T> {
  const hit = store.get(key);
  if (hit !== undefined) return hit as T;

  const pending = inFlight.get(key);
  if (pending) return pending as Promise<T>;

  const promise = load()
    .then((value) => {
      store.set(key, value, { ttl: ttlMs });
      return value;
    })
    .finally(() => inFlight.delete(key));

  inFlight.set(key, promise);
  return promise;
}

export function clearCache() {
  store.clear();
  inFlight.clear();
}
