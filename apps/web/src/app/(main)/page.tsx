import { Suspense, ViewTransition } from "react";
import { firstAppearances, MovieShelf } from "@/components/movie/movie-shelf";
import { Reveal } from "@/components/ui-extra/reveal";
import { CommunitySection } from "@/features/home/community-section";
import { Hero, type HeroSlide } from "@/features/home/hero";
import { PersonalRow } from "@/features/home/personal-row";
import { TrailersSection } from "@/features/home/trailers-section";
import type { MovieDetail } from "@rateflix/shared";
import { getMovie, getMovieList, getRecentReviews, getTrailers } from "@/lib/data/catalog";

const HERO_SLIDES = 8;

function toHeroSlide(movie: MovieDetail): HeroSlide {
  return {
    id: movie.id,
    title: movie.title,
    overview: movie.overview,
    backdropPath: movie.backdropPath,
    posterPath: movie.posterPath,
    // Unreleased films have no votes; show no score rather than 0.0.
    voteAverage: movie.voteCount > 0 ? movie.voteAverage : null,
    year: movie.year,
    runtime: movie.runtime,
    genres: movie.genres.map((g) => g.name),
    trailerKey: movie.trailer?.key ?? null,
  };
}

export default async function HomePage() {
  const [trending, popular, topRated, upcoming, trailers, reviews] = await Promise.all([
    getMovieList("trending"),
    getMovieList("popular"),
    getMovieList("top_rated"),
    getMovieList("upcoming"),
    getTrailers().catch(() => []),
    getRecentReviews(6).catch(() => ({ items: [], nextCursor: null })),
  ]);

  // The hero rotates through the top trending films that have a backdrop. Details come
  // from the cache in parallel; a film whose details fail is just skipped.
  const heroCandidates = trending.results.filter((m) => m.backdropPath).slice(0, HERO_SLIDES);
  const details = await Promise.all(heroCandidates.map((m) => getMovie(m.id).catch(() => null)));
  const slides = details.flatMap((movie) => (movie ? [toHeroSlide(movie)] : []));

  const [popularMorph, topMorph, upcomingMorph] = firstAppearances(
    popular.results,
    topRated.results,
    upcoming.results,
  );

  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="space-y-16 pb-8 md:space-y-20">
        {slides.length > 0 && <Hero slides={slides} />}
        <Suspense fallback={null}>
          <PersonalRow />
        </Suspense>
        <MovieShelf
          title="Popular right now"
          description="What audiences everywhere are watching this week."
          movies={popular.results}
          morphIds={popularMorph}
          href="/browse?sort=popularity"
        />
        <Reveal>
          <CommunitySection reviews={reviews.items} />
        </Reveal>
        <MovieShelf
          title="The all-time greats"
          description="The highest-rated films, with enough votes to mean it."
          movies={topRated.results}
          morphIds={topMorph}
          href="/browse?sort=rating"
        />
        <TrailersSection trailers={trailers} />
        <MovieShelf
          title="Coming soon"
          description="Mark them now, rate them on opening night."
          movies={upcoming.results}
          morphIds={upcomingMorph}
        />
      </div>
    </ViewTransition>
  );
}
