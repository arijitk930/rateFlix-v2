import React from "react";
import { useLocation } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { useSearchMovies } from "../hooks/useSearchMovies";

function useQueryParam(name) {
  const { search } = useLocation();
  return React.useMemo(
    () => new URLSearchParams(search).get(name) || "",
    [search, name]
  );
}

function SearchResults() {
  const q = useQueryParam("query");
  const { movies = [], isLoading, error } = useSearchMovies(q);

  return (
    <section className="px-4 md:px-8 lg:px-16 py-6 text-white min-h-screen bg-gray-900">
      <h1 className="text-2xl sm:text-3xl font-bold mb-4">
        Search results for: {q || ""}
      </h1>
      {isLoading && <p>Loading...</p>}
      {error && <p className="text-red-500">Failed to load results</p>}
      {!isLoading && !error && movies.length === 0 && (
        <p className="text-gray-400">No results.</p>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
        {movies.map((movie) => (
          <MovieCard
            key={movie.id}
            id={movie.id}
            title={movie.title}
            poster={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
            rating={movie.vote_average}
            releaseDate={movie.release_date}
          />
        ))}
      </div>
    </section>
  );
}

export default SearchResults;
