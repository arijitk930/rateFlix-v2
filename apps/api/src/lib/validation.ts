import type { z } from "zod";

/**
 * Parse untrusted input (req.query / req.params / req.body) with a Zod schema.
 * Throws a ZodError on failure, which the error handler turns into a 400.
 *
 * Express 5 makes `req.query` a read-only getter, so we parse into a new value
 * instead of mutating the request.
 */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  return schema.parse(input);
}
