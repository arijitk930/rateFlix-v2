"use client";

import { Bookmark, BookmarkCheck, PenLine } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { RatingScale } from "@/components/movie/rating-scale";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/features/auth/use-auth";
import {
  useMyMovie,
  useRateMovie,
  useRemoveRating,
  useToggleWatchlist,
} from "@/features/social/hooks";
import { cn } from "@/lib/utils";
import { ReviewEditor } from "./review-editor";

/** Everything the signed-in viewer can do with this film: rate, save, review. */
export function MyMoviePanel({ movieId, title }: { movieId: number; title: string }) {
  const { data: me } = useMe();
  const pathname = usePathname();

  if (me === undefined) return <PanelSkeleton />;
  if (me === null) {
    return (
      <div className="border-border bg-card/60 rounded-[var(--radius-2xl)] border p-6">
        <p className="font-display text-3xl">Seen it?</p>
        <p className="text-muted-foreground mt-2">
          Sign in to rate {title}, save it for later or write a review.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(pathname)}`}
          className="bg-foreground text-background mt-5 inline-flex h-11 items-center rounded-full px-6 font-semibold"
        >
          Sign in to rate
        </Link>
      </div>
    );
  }
  return <SignedInPanel movieId={movieId} title={title} />;
}

function SignedInPanel({ movieId, title }: { movieId: number; title: string }) {
  const { data: state, isPending } = useMyMovie(movieId);
  const rate = useRateMovie(movieId);
  const removeRating = useRemoveRating(movieId);
  const watchlist = useToggleWatchlist(movieId);
  const [writing, setWriting] = useState(false);

  if (isPending || !state) return <PanelSkeleton />;

  const inWatchlist = state.inWatchlist;

  /** Clearing a rating is one click, so offer to take it back. */
  function clearRating() {
    const previous = state?.rating?.score;
    removeRating.mutate(undefined, {
      onSuccess: () =>
        toast.success("Rating cleared", {
          description: title,
          action: previous ? { label: "Undo", onClick: () => rate.mutate(previous) } : undefined,
        }),
    });
  }

  function toggleWatchlist() {
    const add = !inWatchlist;
    watchlist.mutate(add, {
      onSuccess: () =>
        toast.success(add ? "Added to your watchlist" : "Removed from your watchlist", {
          description: title,
          action: { label: "Undo", onClick: () => watchlist.mutate(!add) },
        }),
    });
  }
  return (
    <div className="border-border bg-card/60 space-y-6 rounded-[var(--radius-2xl)] border p-5 md:p-6">
      <div>
        <div className="mb-1 flex items-center justify-between">
          <h2 className="font-medium">Your rating</h2>
          {state.rating && (
            <button
              type="button"
              onClick={clearRating}
              className="text-muted-foreground hover:text-foreground text-sm"
            >
              Clear
            </button>
          )}
        </div>
        <RatingScale value={state.rating?.score ?? null} onChange={(score) => rate.mutate(score)} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={toggleWatchlist}
          aria-pressed={inWatchlist}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
            inWatchlist
              ? "bg-foreground text-background border-transparent"
              : "border-border hover:border-foreground/30 hover:bg-muted",
          )}
        >
          {inWatchlist ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
          {inWatchlist ? "In your watchlist" : "Add to watchlist"}
        </button>
        {!state.review && !writing && (
          <button
            type="button"
            onClick={() => setWriting(true)}
            className="border-border hover:border-foreground/30 hover:bg-muted inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors"
          >
            <PenLine className="size-4" /> Write a review
          </button>
        )}
      </div>

      {(writing || state.review) && (
        <ReviewEditor movieId={movieId} review={state.review} onDone={() => setWriting(false)} />
      )}
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="border-border bg-card/60 space-y-4 rounded-[var(--radius-2xl)] border p-6">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-10 w-48 rounded-full" />
    </div>
  );
}
