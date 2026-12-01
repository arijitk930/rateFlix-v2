import type { ApiError } from "@rateflix/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import createError, { isHttpError } from "http-errors";
import { ZodError } from "zod";
import { isProd } from "../config/env";

const STATUS_CODES: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  422: "UNPROCESSABLE_ENTITY",
  429: "TOO_MANY_REQUESTS",
  502: "BAD_GATEWAY",
  503: "SERVICE_UNAVAILABLE",
  504: "GATEWAY_TIMEOUT",
};

export const notFound: RequestHandler = (req, _res, next) => {
  next(createError(404, `Route ${req.method} ${req.path} not found`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let status = 500;
  let body: ApiError = {
    error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
  };

  if (err instanceof ZodError) {
    status = 400;
    body = {
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    };
  } else if (isHttpError(err)) {
    status = err.status;
    body = {
      error: {
        code: typeof err.code === "string" ? err.code : (STATUS_CODES[status] ?? "ERROR"),
        // Only expose messages for client errors (http-errors sets expose=false for 5xx).
        message: err.expose ? err.message : (body.error.message as string),
      },
    };
  }

  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  if (!isProd && status >= 500 && err instanceof Error) {
    body.error.details = { message: err.message };
  }

  res.status(status).json(body);
};
