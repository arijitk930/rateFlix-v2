import type { ApiError } from "@rateflix/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import createError, { type HttpError, isHttpError } from "http-errors";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { isProd } from "../config/env";
import { Prisma } from "../generated/prisma/client";

const STATUS_CODES: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  422: "UNPROCESSABLE_ENTITY",
  429: "TOO_MANY_REQUESTS",
  502: "BAD_GATEWAY",
  503: "SERVICE_UNAVAILABLE",
  504: "GATEWAY_TIMEOUT",
};

export const notFound: RequestHandler = (req, _res, next) => {
  next(createError(404, `Route ${req.method} ${req.path} not found`));
};

/** Normalize known library errors into http-errors. */
function toHttpError(err: unknown): HttpError | undefined {
  if (isHttpError(err)) return err;

  if (err instanceof MulterError) {
    return err.code === "LIMIT_FILE_SIZE"
      ? createError(413, "File is too large")
      : createError(400, "Invalid upload");
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return createError(409, "Already exists");
    if (err.code === "P2025") return createError(404, "Not found");
  }
  return undefined;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let status = 500;
  let body: ApiError = {
    error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
  };

  const httpError = err instanceof ZodError ? undefined : toHttpError(err);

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
  } else if (httpError) {
    status = httpError.status;
    body = {
      error: {
        code:
          typeof httpError.code === "string" ? httpError.code : (STATUS_CODES[status] ?? "ERROR"),
        // Messages we create are written for users; only a bare 500 stays generic.
        message: httpError.expose || status !== 500 ? httpError.message : body.error.message,
        ...(httpError.details !== undefined && { details: httpError.details }),
      },
    };
  }

  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  if (!isProd && status === 500 && err instanceof Error) {
    body.error.details = { message: err.message };
  }

  res.status(status).json(body);
};
