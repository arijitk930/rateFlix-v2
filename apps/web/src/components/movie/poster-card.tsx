import { BookmarkCheck } from "lucide-react";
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
  mine,
  className,
}: {
  movie: PosterCardMovie;
  morph?: boolean;
  priority?: boolean;
  sizes?: string;
  /** The signed-in viewer's own score / watchlist flag, shown bottom-right. */
  mine?: { score: number | null; inWatchlist: boolean } | undefined;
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
        {mine?.score ? (
          <ScoreBadge
            score={mine.score}
            variant="solid"
            label="Your rating"
            className="absolute bottom-2 right-2 shadow-lg"
          />
        ) : mine?.inWatchlist ? (
          <span
            className="absolute bottom-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/60 text-white ring-1 ring-white/15 backdrop-blur-md"
            title="In your watchlist"
          >
            <BookmarkCheck className="size-3.5" aria-label="In your watchlist" />
          </span>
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
