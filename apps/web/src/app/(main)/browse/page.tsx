import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { MovieGridSkeleton } from "@/components/movie/movie-grid";
import { BrowseView } from "@/features/browse/browse-view";
import { getGenres } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Browse films",
  description: "Filter every film by genre and year, sorted by popularity, rating or release date.",
};

export default async function BrowsePage() {
  const genres = await getGenres().catch(() => []);
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-36">
        <h1 className="font-display mb-10 text-[clamp(3.5rem,9vw,7.5rem)]">Browse</h1>
        <Suspense fallback={<MovieGridSkeleton />}>
          <BrowseView genres={genres} />
        </Suspense>
      </div>
    </ViewTransition>
  );
}
