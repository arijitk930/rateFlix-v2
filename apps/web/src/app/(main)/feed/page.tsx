import type { Metadata } from "next";
import { ViewTransition } from "react";
import { FeedView } from "@/features/feed/feed-view";

export const metadata: Metadata = { title: "Feed", robots: { index: false } };

export default function FeedPage() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-36">
        <h1 className="font-display text-[clamp(3.5rem,9vw,7.5rem)]">Feed</h1>
        <p className="text-muted-foreground mb-10 mt-3">
          Ratings and reviews from people you follow.
        </p>
        <FeedView />
      </div>
    </ViewTransition>
  );
}
