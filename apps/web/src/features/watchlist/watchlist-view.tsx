"use client";

import type { CursorPage, ImportLocalResult, WatchlistItem } from "@rateflix/shared";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { MovieGridSkeleton } from "@/components/movie/movie-grid";
import { PosterCard } from "@/components/movie/poster-card";
import { useWatchlist } from "@/features/social/hooks";
import { api } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";

type WatchlistData = InfiniteData<CursorPage<WatchlistItem>, string | undefined>;

export function WatchlistView() {
  const watchlist = useWatchlist();
  const client = useQueryClient();
  const items = watchlist.data?.pages.flatMap((p) => p.items) ?? [];

  // Optimistic removal: the card animates out immediately.
  const remove = useMutation({
    mutationFn: (movieId: number) => api.delete(`/me/watchlist/${movieId}`),
    onMutate: async (movieId) => {
      await client.cancelQueries({ queryKey: qk.watchlist });
      const previous = client.getQueryData<WatchlistData>(qk.watchlist);
      client.setQueryData<WatchlistData>(qk.watchlist, (data) =>
        data
          ? {
              ...data,
              pages: data.pages.map((p) => ({
                ...p,
                items: p.items.filter((i) => i.movie.id !== movieId),
              })),
            }
          : data,
      );
      return { previous };
    },
    onError: (_e, _id, context) => {
      client.setQueryData(qk.watchlist, context?.previous);
      toast.error("Couldn't remove it. Try again.");
    },
    onSettled: (_d, _e, movieId) => {
      client.invalidateQueries({ queryKey: qk.myMovie(movieId) });
      client.invalidateQueries({ queryKey: qk.badgesAll });
    },
  });

  return (
    <div className="space-y-10">
      <LegacyImportBanner />
      {watchlist.isPending ? (
        <MovieGridSkeleton count={12} />
      ) : items.length === 0 ? (
        <div className="border-border rounded-[var(--radius-3xl)] border border-dashed p-10 md:p-16">
          <p className="font-display text-4xl md:text-5xl">Nothing saved yet.</p>
          <p className="text-muted-foreground mt-3 max-w-md">
            Tap “Add to watchlist” on any film and it lands here, ready for movie night.
          </p>
          <Link
            href="/browse"
            className="bg-foreground text-background mt-6 inline-flex h-11 items-center rounded-full px-6 font-semibold"
          >
            Browse films
          </Link>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-5 xl:grid-cols-6">
            <AnimatePresence initial={false} mode="popLayout">
              {items.map((item) => (
                <motion.li
                  key={item.movie.id}
                  layout
                  exit={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  className="group/item relative"
                >
                  <PosterCard movie={item.movie} />
                  <button
                    type="button"
                    onClick={() => remove.mutate(item.movie.id)}
                    aria-label={`Remove ${item.movie.title} from watchlist`}
                    className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/65 text-white opacity-0 ring-1 ring-white/15 backdrop-blur-md transition-opacity focus-visible:opacity-100 group-hover/item:opacity-100 max-md:opacity-100"
                  >
                    <X className="size-4" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {watchlist.hasNextPage && (
            <button
              type="button"
              onClick={() => watchlist.fetchNextPage()}
              disabled={watchlist.isFetchingNextPage}
              className="border-border hover:bg-muted h-11 w-full rounded-full border text-sm font-medium"
            >
              {watchlist.isFetchingNextPage ? "Loading…" : "Show more"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ───────────────────────── v2 localStorage import ─────────────────────────

const V2_WATCHLIST = "rf_watchlist";
const V2_RATINGS = "rf_user_ratings";

function readLegacy() {
  try {
    const watchlist = Object.keys(JSON.parse(localStorage.getItem(V2_WATCHLIST) ?? "{}"))
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0);
    const ratings = Object.entries(JSON.parse(localStorage.getItem(V2_RATINGS) ?? "{}"))
      .map(([id, score]) => ({ movieId: Number(id), score: Math.round(Number(score)) }))
      .filter((r) => Number.isInteger(r.movieId) && r.movieId > 0 && r.score >= 1 && r.score <= 10);
    return { watchlist, ratings };
  } catch {
    return { watchlist: [], ratings: [] };
  }
}

const subscribeStorage = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** Shown once if this browser still has data from the old (v2) RateFlix. */
function LegacyImportBanner() {
  const client = useQueryClient();
  const snapshot = useSyncExternalStore(
    subscribeStorage,
    () => `${localStorage.getItem(V2_WATCHLIST) ?? ""}|${localStorage.getItem(V2_RATINGS) ?? ""}`,
    () => "|",
  );
  const legacy = snapshot === "|" ? { watchlist: [], ratings: [] } : readLegacy();
  const count = legacy.watchlist.length + legacy.ratings.length;

  const importData = useMutation({
    mutationFn: async () => (await api.post<ImportLocalResult>("/me/import-local", legacy)).data,
    onSuccess: (result) => {
      localStorage.removeItem(V2_WATCHLIST);
      localStorage.removeItem(V2_RATINGS);
      window.dispatchEvent(new StorageEvent("storage"));
      toast.success(
        `Imported ${result.watchlist.imported} saved films and ${result.ratings.imported} ratings`,
      );
      client.invalidateQueries({ queryKey: ["me"] });
    },
    onError: () => toast.error("The import didn't finish. Try again."),
  });

  if (count === 0) return null;
  return (
    <div className="border-border bg-card/70 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-2xl)] border p-5">
      <div>
        <p className="font-medium">Bring over your old RateFlix data?</p>
        <p className="text-muted-foreground text-sm">
          This browser has {legacy.watchlist.length} saved films and {legacy.ratings.length} ratings
          from the previous version. Anything already on your account stays as it is.
        </p>
      </div>
      <button
        type="button"
        onClick={() => importData.mutate()}
        disabled={importData.isPending}
        className="bg-foreground text-background h-10 rounded-full px-5 text-sm font-semibold disabled:opacity-60"
      >
        {importData.isPending ? "Importing…" : "Import to my account"}
      </button>
    </div>
  );
}
