import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it, vi } from "vitest";
import { toHttpError } from "../src/lib/tmdb/client";

function upstream(status: number) {
  return new AxiosError("upstream", "ERR_BAD_RESPONSE", undefined, undefined, {
    status,
    statusText: "",
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

describe("toHttpError", () => {
  it("passes through 404 as 404", () => {
    expect(toHttpError(upstream(404)).status).toBe(404);
  });

  it("maps TMDB rate limiting to 503", () => {
    expect(toHttpError(upstream(429)).status).toBe(503);
  });

  it("maps timeouts to 504", () => {
    expect(toHttpError(new AxiosError("timeout", AxiosError.ECONNABORTED)).status).toBe(504);
  });

  it("hides key problems behind a generic 502", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = toHttpError(upstream(401));
    expect(err.status).toBe(502);
    expect(err.message).not.toMatch(/key/i);
    spy.mockRestore();
  });

  it("maps unknown failures to 502", () => {
    expect(toHttpError(new Error("socket hang up")).status).toBe(502);
  });
});
