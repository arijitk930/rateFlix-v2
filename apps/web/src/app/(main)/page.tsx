import { Suspense, ViewTransition } from "react";
import { firstAppearances, MovieShelf } from "@/components/movie/movie-shelf";
import { Reveal } from "@/components/ui-extra/reveal";
import { CommunitySection } from "@/features/home/community-section";
import { Hero } from "@/features/home/hero";
import { PersonalRow } from "@/features/home/personal-row";
import { TrailersSection } from "@/features/home/trailers-section";
import { getMovie, getMovieList, getRecentReviews, getTrailers } from "@/lib/data/catalog";

export default async function HomePage() {
  const [trending, popular, topRated, upcoming, trailers, reviews] = await Promise.all([
    getMovieList("trending"),
    getMovieList("popular"),
    getMovieList("top_rated"),
    getMovieList("upcoming"),
    getTrailers().catch(() => []),
    getRecentReviews(6).catch(() => ({ items: [], nextCursor: null })),
  ]);

  const featured = trending.results.find((m) => m.backdropPath) ?? trending.results[0];
  const hero = featured ? await getMovie(featured.id) : null;
  const upNext = trending.results.filter((m) => m.id !== featured?.id && m.posterPath).slice(0, 3);

  const [popularMorph, topMorph, upcomingMorph] = firstAppearances(
    // The hero film already appears above; keep its morph name unique.
    popular.results.filter((m) => m.id !== hero?.id),
    topRated.results.filter((m) => m.id !== hero?.id),
    upcoming.results.filter((m) => m.id !== hero?.id),
  );

  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="space-y-16 pb-8 md:space-y-20">
        {hero && <Hero movie={hero} upNext={upNext} />}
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
