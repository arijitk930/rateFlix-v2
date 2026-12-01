import { useRef, useMemo } from "react";
import MovieCard from "./MovieCard";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import { useRecommendations } from "../hooks/useRecommendations";
import { useWatchlistLocal } from "../hooks/useWatchlistLocal";

function Recommendations() {
  const { watchlistMap } = useWatchlistLocal();
  const seedMovieId = useMemo(() => {
    const ids = Object.keys(watchlistMap || {});
    return ids.length ? ids[0] : null; // simple heuristic: first watchlist movie
  }, [watchlistMap]);
  const seedMovieTitle = seedMovieId && watchlistMap?.[seedMovieId]?.title;

  const { recommendations, isLoading, error } = useRecommendations(seedMovieId);
  const scrollRef = useRef(null);

  if (!seedMovieId) return null; // show only when user has a seed
  if (isLoading) return <p className="text-white px-6">Loading...</p>;
  if (error)
    return <p className="text-red-500 px-6">Failed to load recommendations</p>;

  const scroll = (direction) => {
    if (!scrollRef.current) return;
    const { clientWidth } = scrollRef.current;
    const scrollAmount = direction === "left" ? -clientWidth : clientWidth;
    scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  return (
    <section className="relative w-full py-8 md:py-12 px-4 md:px-16 bg-gradient-to-b from-gray-900 to-gray-800">
      <div className="md:px-16">
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-white mb-2">
          {seedMovieTitle
            ? `Because You Liked \"${seedMovieTitle}\"`
            : "Because You Liked"}
        </h2>
        <p className="text-gray-400 mb-6 md:mb-8 text-sm md:text-base">
          Recommendations based on your watchlist
        </p>

        <div
          ref={scrollRef}
          className="flex gap-4 md:gap-6 overflow-x-auto pb-4 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {recommendations.map((movie) => (
            <MovieCard
              key={movie.id}
              id={movie.id}
              title={movie.title}
              poster={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              rating={movie.vote_average}
              releaseDate={movie.release_date}
              className="min-w-[130px] sm:min-w-[160px] md:min-w-[200px] lg:min-w-[240px] transition-transform duration-300 hover:scale-105 hover:shadow-xl rounded-xl overflow-hidden"
            />
          ))}
        </div>

        <button
          onClick={() => scroll("left")}
          className="hidden md:flex absolute left-16 top-1/2 -translate-y-1/2 z-20 bg-black/50 p-3 rounded-full hover:bg-black/70 transition cursor-pointer"
        >
          <HiChevronLeft className="text-white " size={20} />
        </button>

        <button
          onClick={() => scroll("right")}
          className="hidden md:flex absolute right-16 top-1/2 -translate-y-1/2 z-20 bg-black/50 p-3 rounded-full hover:bg-black/70 transition cursor-pointer"
        >
          <HiChevronRight className="text-white cursor-pointer" size={24} />
        </button>
      </div>
    </section>
  );
}

export default Recommendations;
