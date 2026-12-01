import { beforeEach, describe, expect, it, vi } from "vitest";
import { cached, clearCache } from "../src/lib/cache";

describe("cached", () => {
  beforeEach(() => clearCache());

  it("returns the cached value on subsequent calls", async () => {
    const load = vi.fn(async () => ({ n: 1 }));
    await cached("k", 60_000, load);
    await cached("k", 60_000, load);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("shares one in-flight request between concurrent callers", async () => {
    const load = vi.fn(() => new Promise<{ n: number }>((r) => setTimeout(() => r({ n: 1 }), 10)));
    const [a, b] = await Promise.all([cached("k", 60_000, load), cached("k", 60_000, load)]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
  });

  it("does not cache failures", async () => {
    const load = vi
      .fn<() => Promise<{ n: number }>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ n: 2 });
    await expect(cached("k", 60_000, load)).rejects.toThrow("boom");
    await expect(cached("k", 60_000, load)).resolves.toEqual({ n: 2 });
  });

  it("expires entries after the TTL", async () => {
    // lru-cache keeps its own clock, so use a short real TTL instead of fake timers.
    const load = vi.fn(async () => ({ n: 1 }));
    await cached("k", 20, load);
    await new Promise((r) => setTimeout(r, 60));
    await cached("k", 20, load);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
