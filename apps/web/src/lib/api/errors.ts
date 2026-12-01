import type { ApiError } from "@rateflix/shared";

/** An error response from the RateFlix API, with its machine-readable code. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }

  static async fromResponse(res: Response) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    return new ApiRequestError(
      res.status,
      body?.error.code ?? "ERROR",
      body?.error.message ?? `Request failed (${res.status})`,
      body?.error.details,
    );
  }
}

/** Field-level message from a validation or conflict error, if any. */
export function fieldErrorOf(error: unknown): { field: string; message: string } | null {
  if (!(error instanceof ApiRequestError)) return null;
  const details = error.details as
    { field?: string } | { path: string; message: string }[] | undefined;
  if (Array.isArray(details) && details[0])
    return { field: details[0].path, message: details[0].message };
  if (details && "field" in details && details.field)
    return { field: details.field, message: error.message };
  return null;
}
