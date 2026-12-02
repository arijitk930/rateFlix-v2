import type { MovieDetail } from "@rateflix/shared";
import { tmdbImage } from "@rateflix/shared";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { PosterImage } from "@/components/movie/poster-image";
import { ShelfScroller } from "@/components/movie/shelf-scroller";
import { TrailerDialog } from "@/components/movie/trailer-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Reveal } from "@/components/ui-extra/reveal";
import { AiSummary } from "@/features/ai/ai-summary";
import { MovieReviews } from "@/features/movie/movie-reviews";
import { MyMoviePanel } from "@/features/movie/my-movie-panel";
import { ScorePair } from "@/features/movie/score-pair";
import { getMovie, getMovieReviews } from "@/lib/data/catalog";
import { formatRuntime } from "@/lib/format";

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({ params }: PageProps<"/movie/[id]">): Promise<Metadata> {
  const id = parseId((await params).id);
  const movie = id ? await getMovie(id) : null;
  if (!movie) return { title: "Movie not found" };
  const image = tmdbImage(movie.backdropPath, "w1280") ?? tmdbImage(movie.posterPath, "w780");
  const description = movie.overview.slice(0, 200);
  return {
    title: movie.year ? `${movie.title} (${movie.year})` : movie.title,
    description,
    openGraph: { title: movie.title, description, images: image ? [image] : [] },
    twitter: { card: "summary_large_image" },
  };
}

export default function MoviePage(props: PageProps<"/movie/[id]">) {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="skeleton-out" default="none">
          <MovieSkeleton />
        </ViewTransition>
      }
    >
      <ViewTransition enter="content-in" default="none">
        <MovieContent params={props.params} />
      </ViewTransition>
    </Suspense>
  );
}

async function MovieContent({ params }: Pick<PageProps<"/movie/[id]">, "params">) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const [movie, reviews] = await Promise.all([
    getMovie(id),
    getMovieReviews(id).catch(() => ({ items: [], nextCursor: null })),
  ]);
  if (!movie) notFound();

  return (
    <article>
      <Backdrop movie={movie} />
      <div className="relative mx-auto -mt-[28vh] grid max-w-[1400px] gap-10 px-5 md:-mt-[34vh] md:grid-cols-[minmax(0,300px)_1fr] md:gap-14 md:px-10">
        <div className="mx-auto w-48 md:sticky md:top-24 md:mx-0 md:w-full md:self-start">
          <ViewTransition name={`poster-${movie.id}`} share="poster-morph" default="none">
            <PosterImage
              path={movie.posterPath}
              title={movie.title}
              priority
              sizes="(min-width: 768px) 300px, 192px"
              className="shadow-[0_40px_80px_-20px_rgb(0_0_0/0.7)]"
            />
          </ViewTransition>
          {movie.trailer && (
            <div className="mt-4 hidden md:block">
              <TrailerDialog youtubeKey={movie.trailer.key} title={movie.title}>
                <button
                  type="button"
                  className="border-border bg-card/70 hover:bg-muted h-11 w-full rounded-full border text-sm font-medium backdrop-blur transition-colors"
                >
                  Watch trailer
                </button>
              </TrailerDialog>
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-12">
          <Header movie={movie} />
          <ScorePair
            tmdb={movie.voteAverage}
            tmdbVotes={movie.voteCount}
            community={movie.community}
          />
          <Reveal>
            <MyMoviePanel movieId={movie.id} title={movie.title} />
          </Reveal>
          {movie.overview && (
            <Reveal>
              <section className="max-w-2xl">
                <h2 className="text-muted-foreground mb-3 font-medium">Story</h2>
                <p className="text-foreground/85 text-lg leading-relaxed">{movie.overview}</p>
              </section>
            </Reveal>
          )}
          {/* The shelf has its own scroll-reveal, so no extra Reveal wrapper. */}
          <Cast movie={movie} />
          <Reveal>
            <AiSummary movieId={movie.id} />
          </Reveal>
          <Reveal>
            <MovieReviews movieId={movie.id} initialTop={reviews} />
          </Reveal>
        </div>
      </div>
    </article>
  );
}

function Backdrop({ movie }: { movie: MovieDetail }) {
  const src = tmdbImage(movie.backdropPath, "w1280");
  return (
    <div className="hero-screen relative h-[52vh] min-h-[360px] overflow-hidden md:h-[64vh]">
      {src && (
        <Image src={src} alt="" fill priority sizes="100vw" className="object-cover object-top" />
      )}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, rgb(var(--hero-scrim)) 8%, rgb(var(--hero-scrim) / 0.6) 45%, rgb(var(--hero-scrim) / 0.25))",
        }}
      />
    </div>
  );
}

function Header({ movie }: { movie: MovieDetail }) {
  const facts = [
    movie.year ? String(movie.year) : null,
    formatRuntime(movie.runtime),
    movie.directors.length
      ? `Directed by ${movie.directors.map((d) => d.name).join(" and ")}`
      : null,
  ].filter(Boolean);

  return (
    <header className="space-y-5 pt-2 md:pt-[22vh]">
      <h1 className="font-display text-balance text-[clamp(3rem,8vw,7rem)]">{movie.title}</h1>
      {movie.tagline && <p className="text-foreground/70 text-xl">{movie.tagline}</p>}
      <div className="flex flex-wrap gap-2">
        {facts.map((fact) => (
          <span
            key={fact}
            className="tabular bg-foreground/[0.07] text-foreground/80 rounded-full px-3 py-1 text-sm"
          >
            {fact}
          </span>
        ))}
        {movie.genres.map((g) => (
          <Link
            key={g.id}
            href={`/browse?genre=${g.id}`}
            className="border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground rounded-full border px-3 py-1 text-sm transition-colors"
          >
            {g.name}
          </Link>
        ))}
      </div>
    </header>
  );
}

function Cast({ movie }: { movie: MovieDetail }) {
  if (movie.cast.length === 0) return null;
  return (
    <section>
      {/* Same scroller as the movie rows: arrows, drag, edge fade, keyboard. */}
      <ShelfScroller
        label="Cast"
        header={<h2 className="text-muted-foreground font-medium">Cast</h2>}
      >
        {movie.cast.map((person) => {
          const photo = tmdbImage(person.profilePath, "w185");
          return (
            <div key={`${person.id}-${person.character}`} className="w-24 shrink-0 snap-start">
              <div className="bg-muted ring-border relative aspect-square overflow-hidden rounded-full ring-1">
                {photo ? (
                  <Image src={photo} alt="" fill sizes="96px" className="object-cover" />
                ) : (
                  <span className="font-display text-muted-foreground absolute inset-0 flex items-center justify-center text-3xl">
                    {person.name.slice(0, 1)}
                  </span>
                )}
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-medium leading-tight">{person.name}</p>
              <p className="text-muted-foreground line-clamp-2 text-xs">{person.character}</p>
            </div>
          );
        })}
      </ShelfScroller>
    </section>
  );
}

function MovieSkeleton() {
  return (
    <div>
      <Skeleton className="hero-screen h-[52vh] min-h-[360px] md:h-[64vh]" />
      <div className="relative mx-auto -mt-[28vh] grid max-w-[1400px] gap-10 px-5 md:-mt-[34vh] md:grid-cols-[300px_1fr] md:px-10">
        <Skeleton className="mx-auto aspect-[2/3] w-48 rounded-[var(--radius-poster)] md:w-full" />
        <div className="space-y-6 md:pt-[22vh]">
          <Skeleton className="h-20 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-32 w-full max-w-xl" />
        </div>
      </div>
    </div>
  );
}
