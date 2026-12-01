import createError from "http-errors";
import { z } from "zod";

/**
 * Opaque keyset-pagination cursors. The client gets a base64url string and
 * passes it back unchanged; we decode and validate it against a schema, so a
 * tampered cursor is just a 400.
 */
export function encodeCursor(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export function decodeCursor<T extends z.ZodType>(
  schema: T,
  cursor: string | undefined,
): z.output<T> | undefined {
  if (!cursor) return undefined;
  try {
    return schema.parse(JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")));
  } catch {
    throw createError(400, "Invalid cursor", { code: "INVALID_CURSOR" });
  }
}

/** Common cursor: timestamp plus a tiebreaker id. */
export const TimeCursorSchema = z.object({ t: z.iso.datetime(), id: z.string() });

/**
 * Fetch `limit + 1` rows, return `limit` and a cursor for the next page if the
 * extra row exists.
 */
export function paginate<T>(rows: T[], limit: number, cursorOf: (last: T) => unknown) {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items.at(-1);
  return { items, nextCursor: hasMore && last ? encodeCursor(cursorOf(last)) : null };
}
