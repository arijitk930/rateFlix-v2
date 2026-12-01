import type { ReactNode } from "react";
import Link from "next/link";
import { PosterCard, type PosterCardMovie } from "./poster-card";
import { ShelfScroller } from "./shelf-scroller";

/** A titled, horizontally scrolling row of posters. */
export function MovieShelf({
  title,
  description,
  movies,
  href,
  morphIds,
  action,
}: {
  title: string;
  description?: string;
  movies: PosterCardMovie[];
  href?: string;
  /** Ids allowed to carry the poster morph on this page (first appearance only). */
  morphIds?: Set<number>;
  action?: ReactNode;
}) {
  if (movies.length === 0) return null;
  return (
    <section className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
      <ShelfScroller
        label={title}
        header={<ShelfHeading title={title} description={description} />}
        action={
          action ??
          (href && (
            <Link
              href={href}
              className="text-muted-foreground hover:bg-muted hover:text-foreground shrink-0 rounded-full px-3 py-2 text-sm transition-colors"
            >
              See all
            </Link>
          ))
        }
      >
        {movies.map((movie, i) => (
          <div key={movie.id} className="w-[42vw] shrink-0 snap-start sm:w-44 lg:w-48">
            <PosterCard
              movie={movie}
              morph={morphIds ? morphIds.has(movie.id) : true}
              priority={i < 2}
              sizes="(min-width: 1024px) 192px, (min-width: 640px) 176px, 42vw"
            />
          </div>
        ))}
      </ShelfScroller>
    </section>
  );
}

export function ShelfHeading({ title, description }: { title: string; description?: string }) {
  return (
    <>
      <h2 className="font-display text-balance text-4xl md:text-5xl">{title}</h2>
      {description && <p className="text-muted-foreground mt-2 max-w-prose">{description}</p>}
    </>
  );
}

/**
 * Give the poster morph to each film's first appearance across several
 * shelves, so view-transition names stay unique on the page.
 */
export function firstAppearances(...lists: { id: number }[][]): Set<number>[] {
  const seen = new Set<number>();
  return lists.map((list) => {
    const mine = new Set<number>();
    for (const { id } of list) {
      if (!seen.has(id)) {
        seen.add(id);
        mine.add(id);
      }
    }
    return mine;
  });
}
