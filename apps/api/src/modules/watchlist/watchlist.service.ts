import type { CursorPage, CursorQuery, WatchlistItem } from "@rateflix/shared";
import { z } from "zod";
import { decodeCursor, paginate } from "../../lib/cursor";
import { prisma } from "../../lib/prisma";
import { ensureMovie, toSnapshot } from "../library/movie-store";

/** Idempotent: adding twice keeps the original addedAt. */
export async function addToWatchlist(userId: string, movieId: number) {
  await ensureMovie(movieId);
  await prisma.watchlistItem.createMany({ data: [{ userId, movieId }], skipDuplicates: true });
  return { inWatchlist: true };
}

export async function removeFromWatchlist(userId: string, movieId: number) {
  await prisma.watchlistItem.deleteMany({ where: { userId, movieId } });
  return { inWatchlist: false };
}

const WatchlistCursorSchema = z.object({ t: z.iso.datetime(), id: z.number().int() });

export async function listWatchlist(
  userId: string,
  { cursor, limit }: CursorQuery,
): Promise<CursorPage<WatchlistItem>> {
  const after = decodeCursor(WatchlistCursorSchema, cursor);
  const rows = await prisma.watchlistItem.findMany({
    where: {
      userId,
      ...(after && {
        OR: [
          { addedAt: { lt: new Date(after.t) } },
          { addedAt: new Date(after.t), movieId: { lt: after.id } },
        ],
      }),
    },
    include: { movie: true },
    orderBy: [{ addedAt: "desc" }, { movieId: "desc" }],
    take: limit + 1,
  });
  const page = paginate(rows, limit, (r) => ({ t: r.addedAt.toISOString(), id: r.movieId }));
  return {
    items: page.items.map((r) => ({
      addedAt: r.addedAt.toISOString(),
      movie: toSnapshot(r.movie),
    })),
    nextCursor: page.nextCursor,
  };
}
