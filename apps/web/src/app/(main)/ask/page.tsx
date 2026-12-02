import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { MovieGridSkeleton } from "@/components/movie/movie-grid";
import { AskView } from "@/features/ai/ask-view";

export const metadata: Metadata = {
  title: "Ask",
  description: "Describe the film you're in the mood for, in your own words.",
};

export default function AskPage() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-36">
        <h1 className="font-display text-[clamp(3.5rem,9vw,7.5rem)]">Ask</h1>
        <p className="text-muted-foreground mb-10 mt-3 max-w-xl">
          Describe what you&apos;re in the mood for, the way you&apos;d tell a friend.
        </p>
        <Suspense fallback={<MovieGridSkeleton count={12} />}>
          <AskView />
        </Suspense>
      </div>
    </ViewTransition>
  );
}
