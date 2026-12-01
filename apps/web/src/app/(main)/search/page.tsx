import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { MovieGridSkeleton } from "@/components/movie/movie-grid";
import { SearchView } from "@/features/search/search-view";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-36">
        <h1 className="font-display mb-10 text-[clamp(3.5rem,9vw,7.5rem)]">Search</h1>
        <Suspense fallback={<MovieGridSkeleton count={12} />}>
          <SearchView />
        </Suspense>
      </div>
    </ViewTransition>
  );
}
