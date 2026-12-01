"use client";

import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiError } from "@rateflix/shared";
import { ApiRequestError } from "./errors";

/**
 * Browser API client. Requests go to same-origin /api (proxied to Express by
 * Next), so the httpOnly auth cookies ride along automatically.
 */
export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: { Accept: "application/json" },
});

let refreshing: Promise<void> | null = null;

/** One refresh at a time: concurrent 401s wait for the same request. */
function refreshSession() {
  refreshing ??= axios
    .post("/api/auth/refresh", null, { withCredentials: true })
    .then(() => undefined)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const config = error.config as RetriableConfig | undefined;
    const code = error.response?.data?.error?.code;

    // Access token expired: refresh silently, then replay the request once.
    if (code === "TOKEN_EXPIRED" && config && !config._retried) {
      config._retried = true;
      try {
        await refreshSession();
        return api(config);
      } catch {
        // Fall through: the session is gone; callers treat it as signed out.
      }
    }

    const body = error.response?.data?.error;
    throw new ApiRequestError(
      error.response?.status ?? 0,
      body?.code ?? (error.response ? "ERROR" : "NETWORK_ERROR"),
      body?.message ??
        (error.response ? "Something went wrong" : "Can't reach RateFlix. Check your connection."),
      body?.details,
    );
  },
);
