import Link from "next/link";
import { ViewTransition } from "react";
import { cn } from "@/lib/utils";
import { PosterImage } from "./poster-image";
import { ScoreBadge } from "./score-badge";

export interface PosterCardMovie {
  id: number;
  title: string;
  posterPath: string | null;
  year: number | null;
  voteAverage?: number;
}

/**
 * Poster + title. With `morph`, the poster carries a shared view-transition
 * name so it flies into the movie page's poster slot on navigation. Only one
 * card per page may morph for a given film (names must be unique).
 */
export function PosterCard({
  movie,
  morph = true,
  priority,
  sizes,
  className,
}: {
  movie: PosterCardMovie;
  morph?: boolean;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const poster = (
    <PosterImage path={movie.posterPath} title={movie.title} priority={priority} sizes={sizes} />
  );

  return (
    <Link
      href={`/movie/${movie.id}`}
      className={cn("group block rounded-[var(--radius-poster)] outline-offset-4", className)}
    >
      <div className="relative transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:-translate-y-1.5">
        {morph ? (
          <ViewTransition name={`poster-${movie.id}`} share="poster-morph" default="none">
            {poster}
          </ViewTransition>
        ) : (
          poster
        )}
        {movie.voteAverage ? (
          <ScoreBadge
            score={movie.voteAverage}
            label="TMDB score"
            className="absolute left-2 top-2"
          />
        ) : null}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[var(--radius-poster)] opacity-0 shadow-[0_24px_48px_-12px_rgb(0_0_0/0.6)] transition-opacity duration-500 group-hover:opacity-100"
        />
      </div>
      <div className="mt-3 space-y-0.5 pr-2">
        <p className="text-foreground/90 group-hover:text-foreground line-clamp-1 font-medium leading-snug transition-colors">
          {movie.title}
        </p>
        {movie.year && <p className="tabular text-muted-foreground text-sm">{movie.year}</p>}
      </div>
    </Link>
  );
}
