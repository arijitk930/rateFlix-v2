"use client";

import type { MovieSummary } from "@rateflix/shared";
import { PosterCard } from "./poster-card";
import { ShelfScroller } from "./shelf-scroller";

/** Client-rendered shelf for personal rows (no morph: ids may repeat server shelves). */
export function MovieShelfClient({
  title,
  description,
  movies,
}: {
  title: string;
  description?: string;
  movies: MovieSummary[];
}) {
  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
      <div className="mb-5">
        <h2 className="font-display text-balance text-4xl md:text-5xl">{title}</h2>
        {description && <p className="text-muted-foreground mt-2 max-w-prose">{description}</p>}
      </div>
      <ShelfScroller label={title}>
        {movies.map((movie) => (
          <div key={movie.id} className="w-[42vw] shrink-0 snap-start sm:w-44 lg:w-48">
            <PosterCard movie={movie} morph={false} />
          </div>
        ))}
      </ShelfScroller>
    </section>
  );
}
