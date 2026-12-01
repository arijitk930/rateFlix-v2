import type { MovieDetail, MovieSummary } from "@rateflix/shared";
import { tmdbImage } from "@rateflix/shared";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ScoreBadge } from "@/components/movie/score-badge";
import { TrailerDialog } from "@/components/movie/trailer-dialog";
import { formatRuntime } from "@/lib/format";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * Today's most-trending film, full-bleed. The backdrop drifts slowly and the
 * credits rise in sequence: the page's single orchestrated moment.
 */
export function Hero({ movie, upNext }: { movie: MovieDetail; upNext: MovieSummary[] }) {
  const backdrop = tmdbImage(movie.backdropPath, "original");
  const genres = movie.genres
    .slice(0, 2)
    .map((g) => g.name)
    .join(" / ");
  const meta = [movie.year, formatRuntime(movie.runtime), genres].filter(Boolean);

  return (
    // Always "dark": the screen in a screening room is dark whatever the house lights are.
    <section className="hero-screen bg-background text-foreground dark relative isolate flex min-h-[calc(100svh-6.5rem)] items-end overflow-hidden">
      {backdrop && (
        <div className="absolute inset-0 -z-10">
          <Image
            src={backdrop}
            alt=""
            fill
            priority
            sizes="100vw"
            className="animate-dolly object-cover object-[center_25%]"
          />
        </div>
      )}
      {/* Scrims: fade into the page at the bottom, keep text legible on the left. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(to top, rgb(var(--hero-scrim)) 4%, rgb(var(--hero-scrim) / 0.75) 32%, transparent 70%), linear-gradient(to right, rgb(var(--hero-scrim) / 0.85), transparent 65%)",
        }}
      />

      {/* The screen is inset 12px (16px md), so pad 12px/16px less to keep the text on the page grid. */}
      <div className="mx-auto grid w-full max-w-[1368px] gap-10 px-2 pb-16 pt-20 md:px-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="max-w-3xl">
          <p className="animate-rise text-foreground/70 mb-4 text-sm" style={step(0)}>
            Trending today
          </p>
          <h1
            className="animate-rise font-display text-balance text-[clamp(3.5rem,11vw,9.5rem)]"
            style={step(1)}
          >
            {movie.title}
          </h1>
          <div
            className="animate-rise text-foreground/80 mt-6 flex flex-wrap items-center gap-x-5 gap-y-2"
            style={step(2)}
          >
            <ScoreBadge
              score={movie.voteAverage}
              variant="dot"
              label="TMDB score"
              className="text-base"
            />
            {meta.map((item) => (
              <span key={String(item)} className="tabular">
                {item}
              </span>
            ))}
          </div>
          {movie.overview && (
            <p
              className="animate-rise text-foreground/75 mt-5 line-clamp-3 max-w-xl text-lg leading-relaxed"
              style={step(3)}
            >
              {movie.overview}
            </p>
          )}
          <div className="animate-rise mt-8 flex flex-wrap gap-3" style={step(4)}>
            <Link
              href={`/movie/${movie.id}`}
              className="bg-foreground text-background inline-flex h-11 items-center rounded-full px-6 font-semibold transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              Rate this film
            </Link>
            {movie.trailer && <TrailerDialog youtubeKey={movie.trailer.key} title={movie.title} />}
          </div>
        </div>

        {upNext.length > 0 && (
          <aside
            className="animate-rise hidden lg:block"
            style={step(5)}
            aria-label="Also trending"
          >
            <p className="text-foreground/60 mb-3 text-sm">Also trending</p>
            <ol className="flex gap-3">
              {upNext.map((m) => {
                const poster = tmdbImage(m.posterPath, "w185");
                return (
                  <li key={m.id}>
                    <Link
                      href={`/movie/${m.id}`}
                      className="group block w-24 overflow-hidden rounded-[var(--radius-poster)] ring-1 ring-white/10"
                      title={m.title}
                    >
                      {poster && (
                        <Image
                          src={poster}
                          alt={m.title}
                          width={96}
                          height={144}
                          className="aspect-[2/3] object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-105"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </aside>
        )}
      </div>
    </section>
  );
}
