import axios, { AxiosError } from "axios";
import createError, { type HttpError } from "http-errors";
import { env } from "../../config/env";

const tmdbHttp = axios.create({
  baseURL: "https://api.themoviedb.org/3",
  timeout: 8_000,
  params: { api_key: env.TMDB_API_KEY, language: "en-US" },
  headers: { Accept: "application/json" },
});

type Params = Record<string, string | number | boolean | undefined>;

/**
 * The only way the API talks to TMDB. Paths are built by our own services from
 * validated input, so clients can never reach arbitrary TMDB endpoints, and the
 * key never leaves the server.
 */
export async function tmdbGet<T>(path: string, params: Params = {}): Promise<T> {
  try {
    const res = await tmdbHttp.get<T>(path, { params });
    return res.data;
  } catch (err) {
    throw toHttpError(err);
  }
}

/** Translate upstream failures into errors that are safe to show our clients. */
export function toHttpError(err: unknown): HttpError {
  if (err instanceof AxiosError) {
    if (err.code === AxiosError.ECONNABORTED || err.code === AxiosError.ETIMEDOUT) {
      return createError(504, "The movie database took too long to respond");
    }
    const status = err.response?.status;
    if (status === 404) return createError(404, "Not found");
    if (status === 429) return createError(503, "The movie database is busy, try again shortly");
    if (status === 401) {
      // Misconfigured key on our side: log loudly, but don't tell the client about it.
      console.error("TMDB rejected the API key — check TMDB_API_KEY");
    }
  }
  return createError(502, "The movie database is unavailable");
}
