import { useRef } from "react";
import { useMovies } from "../hooks/useMovies";
import MovieCard from "./MovieCard";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";

function TopRatedMovies() {
  const { movies, isLoading, error } = useMovies("top_rated");
  const scrollRef = useRef(null);

  if (isLoading) return <p className="text-white">Loading...</p>;
  if (error) return <p className="text-red-500">Error: {error.message}</p>;

  const scroll = (direction) => {
    if (!scrollRef.current) return;
    const { clientWidth } = scrollRef.current;
    const scrollAmount = direction === "left" ? -clientWidth : clientWidth;
    scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  return (
    <section className="relative w-full py-8 md:py-12 px-4 md:px-16 bg-gradient-to-b from-gray-800 via-gray-700 to-gray-800">
      {/* Title */}
      <div className="md:px-16">
        <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-white mb-2">
          Top Rated Movies
        </h2>
        <p className="text-gray-400 mb-6 md:mb-8 text-sm md:text-base">
          Critically acclaimed films with the highest ratings
        </p>

        {/* Left fade */}
        <div className="hidden md:block absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-gray-800 to-transparent pointer-events-none z-10" />

        {/* Scrollable Movie Row */}
        <div
          ref={scrollRef}
          className="flex gap-4 md:gap-6 overflow-x-auto pb-4 scroll-smooth 
        [scrollbar-width:none] [-ms-overflow-style:none] 
        [&::-webkit-scrollbar]:hidden"
        >
          {movies?.map((movie) => (
            <MovieCard
              key={movie.id}
              id={movie.id}
              title={movie.title}
              poster={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              rating={movie.vote_average}
              releaseDate={movie.release_date}
              className="min-w-[130px] sm:min-w-[160px] md:min-w-[200px] lg:min-w-[240px] 
          transition-transform duration-300 hover:scale-105 hover:shadow-xl rounded-xl overflow-hidden"
            />
          ))}
        </div>

        {/* Right fade */}
        <div className="hidden md:block absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-gray-800 to-transparent pointer-events-none z-10" />

        {/* Scroll buttons */}
        <button
          onClick={() => scroll("left")}
          className="hidden md:flex absolute left-16 top-1/2 -translate-y-1/2 z-20 
        bg-black/50 p-3 rounded-full hover:bg-black/70 transition cursor-pointer"
        >
          <HiChevronLeft className="text-white " size={20} />
        </button>

        <button
          onClick={() => scroll("right")}
          className="hidden md:flex absolute right-16 top-1/2 -translate-y-1/2 z-20 
        bg-black/50 p-3 rounded-full hover:bg-black/70 transition cursor-pointer"
        >
          <HiChevronRight className="text-white cursor-pointer" size={24} />
        </button>
      </div>
    </section>
  );
}

export default TopRatedMovies;
