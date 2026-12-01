"use client";

import type { CursorPage, Review } from "@rateflix/shared";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ReviewCard } from "@/components/review/review-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Segmented } from "@/components/ui-extra/segmented";
import { useMe } from "@/features/auth/use-auth";
import { useMovieReviews } from "@/features/social/hooks";

/**
 * Reviews for a film. Server-rendered first page (anonymous) as initial data,
 * then refetched in the browser so likes reflect the signed-in viewer.
 */
export function MovieReviews({
  movieId,
  initialTop,
}: {
  movieId: number;
  initialTop: CursorPage<Review>;
}) {
  const [sort, setSort] = useState<"top" | "recent">("top");
  const { data: me } = useMe();
  const reviews = useMovieReviews(movieId, sort, sort === "top" ? initialTop : undefined);
  const items = reviews.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <section aria-labelledby="reviews-heading">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h2 id="reviews-heading" className="font-display text-5xl">
          Reviews
        </h2>
        <Segmented
          label="Sort reviews"
          value={sort}
          onChange={setSort}
          options={[
            { value: "top", label: "Most liked" },
            { value: "recent", label: "Newest" },
          ]}
        />
      </div>

      {reviews.isPending ? (
        <div className="space-y-8">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-8 w-56 rounded-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="border-border text-muted-foreground rounded-[var(--radius-2xl)] border border-dashed p-8">
          No reviews yet. Rate it above and be the first to say what you thought.
        </p>
      ) : (
        <ul className="divide-border divide-y">
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((review) => (
              <motion.li
                key={`${sort}-${review.id}`}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="py-7 first:pt-0"
              >
                <ReviewCard review={review} viewerUsername={me?.username} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {reviews.hasNextPage && (
        <button
          type="button"
          onClick={() => reviews.fetchNextPage()}
          disabled={reviews.isFetchingNextPage}
          className="border-border hover:bg-muted mt-6 h-11 w-full rounded-full border text-sm font-medium transition-colors disabled:opacity-60"
        >
          {reviews.isFetchingNextPage ? "Loading…" : "Show more reviews"}
        </button>
      )}
    </section>
  );
}
