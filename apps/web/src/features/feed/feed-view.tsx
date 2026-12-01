"use client";

import type { FeedItem } from "@rateflix/shared";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { PosterImage } from "@/components/movie/poster-image";
import { ScoreBadge } from "@/components/movie/score-badge";
import { ReviewCard } from "@/components/review/review-card";
import { Skeleton } from "@/components/ui/skeleton";
import { RelativeTime } from "@/components/ui-extra/relative-time";
import { UserAvatar } from "@/components/user/user-avatar";
import { useMe } from "@/features/auth/use-auth";
import { useFeed } from "@/features/social/hooks";
import { SCORE_WORDS } from "@/lib/score";

export function FeedView() {
  const feed = useFeed();
  const { data: me } = useMe();
  const reduceMotion = useReducedMotion();
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];
  const firstPage = feed.data?.pages[0]?.items.length ?? 0;

  if (feed.isPending) {
    return (
      <div className="space-y-6">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full rounded-[var(--radius-2xl)]" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="border-border rounded-[var(--radius-3xl)] border border-dashed p-10 md:p-16">
        <p className="font-display text-4xl md:text-5xl">Your feed is quiet.</p>
        <p className="text-muted-foreground mt-3 max-w-md">
          Follow people from their profile and their ratings and reviews show up here. Reviewers on
          the home page are a good place to start.
        </p>
        <Link
          href="/"
          className="bg-foreground text-background mt-6 inline-flex h-11 items-center rounded-full px-6 font-semibold"
        >
          Find people to follow
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <ol className="before:bg-border relative space-y-4 before:absolute before:bottom-2 before:left-[19px] before:top-2 before:w-px">
        {items.map((item, i) => (
          <motion.li
            key={`${item.type}-${item.user.username}-${item.movie.id}-${item.at}`}
            initial={i < firstPage || reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative pl-14"
          >
            <span className="absolute left-0 top-1">
              <UserAvatar user={item.user} className="ring-background size-10 ring-4" />
            </span>
            {item.type === "rating" ? (
              <RatingItem item={item} />
            ) : (
              <div className="border-border bg-card/50 rounded-[var(--radius-2xl)] border p-5">
                <ReviewCard review={item.review} showMovie viewerUsername={me?.username} clamp />
              </div>
            )}
          </motion.li>
        ))}
      </ol>
      {feed.hasNextPage && (
        <button
          type="button"
          onClick={() => feed.fetchNextPage()}
          disabled={feed.isFetchingNextPage}
          className="border-border hover:bg-muted ml-14 mt-8 h-11 w-[calc(100%-3.5rem)] rounded-full border text-sm font-medium"
        >
          {feed.isFetchingNextPage ? "Loading…" : "Show older activity"}
        </button>
      )}
    </div>
  );
}

function RatingItem({ item }: { item: Extract<FeedItem, { type: "rating" }> }) {
  return (
    <div className="border-border bg-card/50 flex items-center gap-4 rounded-[var(--radius-2xl)] border p-4">
      <Link href={`/movie/${item.movie.id}`} className="w-12 shrink-0" tabIndex={-1} aria-hidden>
        <PosterImage path={item.movie.posterPath} title={item.movie.title} sizes="48px" />
      </Link>
      <p className="min-w-0 flex-1">
        <Link href={`/u/${item.user.username}`} className="font-medium hover:underline">
          {item.user.displayName}
        </Link>{" "}
        <span className="text-muted-foreground">rated</span>{" "}
        <Link href={`/movie/${item.movie.id}`} className="font-medium hover:underline">
          {item.movie.title}
        </Link>
        <span className="text-muted-foreground block text-sm">
          {SCORE_WORDS[item.score]}, <RelativeTime date={item.at} />
        </span>
      </p>
      <ScoreBadge
        score={item.score}
        variant="solid"
        label="Their rating"
        className="h-8 min-w-11 text-sm"
      />
    </div>
  );
}
