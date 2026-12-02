"use client";

import type { MovieSummary } from "@rateflix/shared";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useBadges } from "@/features/social/hooks";
import { PosterCard } from "./poster-card";

/**
 * Responsive poster grid with infinite loading. Only newly appended pages
 * animate in (it answers the user scrolling); the first page appears as-is.
 */
export function MovieGrid({
  pages,
  hasMore,
  loadingMore,
  onLoadMore,
}: {
  pages: MovieSummary[][];
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const sentinel = useRef<HTMLDivElement>(null);
  const movies = dedupe(pages.flat());
  const badges = useBadges(movies.map((m) => m.id).slice(-100));

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !loadingMore) onLoadMore();
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, onLoadMore]);

  const firstPageSize = pages[0]?.length ?? 0;

  return (
    <>
      <ul className="spotlight-group grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-5 xl:grid-cols-6">
        {movies.map((movie, i) => (
          <motion.li
            key={movie.id}
            initial={i < firstPageSize || reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.5,
              ease: [0.16, 1, 0.3, 1],
              delay: ((i - firstPageSize) % 20) * 0.025,
            }}
          >
            <PosterCard
              movie={movie}
              mine={badges.data?.[String(movie.id)]}
              sizes="(min-width: 1280px) 16vw, (min-width: 1024px) 19vw, (min-width: 640px) 31vw, 47vw"
            />
          </motion.li>
        ))}
        {loadingMore &&
          Array.from({ length: 6 }, (_, i) => (
            <li key={`skeleton-${i}`} className="space-y-3">
              <Skeleton className="aspect-[2/3] rounded-[var(--radius-poster)]" />
              <Skeleton className="h-4 w-3/4" />
            </li>
          ))}
      </ul>
      <div ref={sentinel} aria-hidden className="h-px" />
      {!hasMore && movies.length > 0 && (
        <p className="text-muted-foreground mt-16 text-center text-sm">
          That&apos;s everything that matches.
        </p>
      )}
    </>
  );
}

/** TMDB occasionally repeats a film across pages while popularity shifts. */
function dedupe(movies: MovieSummary[]) {
  const seen = new Set<number>();
  return movies.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
}

export function MovieGridSkeleton({ count = 18 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="space-y-3">
          <Skeleton className="aspect-[2/3] rounded-[var(--radius-poster)]" />
          <Skeleton className="h-4 w-3/4" />
        </li>
      ))}
    </ul>
  );
}
