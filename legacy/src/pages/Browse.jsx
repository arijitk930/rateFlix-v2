// pages/Browse.jsx
import React from "react";
import { useState, useEffect } from "react";
import { useBrowseMovies, useGenres } from "../hooks/useBrowseMovies";
// Note: We intentionally do NOT use the shared Search component here to avoid its autocomplete dropdown.
import MovieCard from "../components/MovieCard";
import { Spinner } from "../components/Spinner";
import { SpinnerMini } from "../components/SpinnerMini";
import { ErrorMessage } from "../components/ErrorMessage";

function sortMovies(movies, sortBy) {
  const arr = [...(movies || [])];
  switch (sortBy) {
    case "rating":
      return arr.sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
    case "latest":
      return arr.sort(
        (a, b) => new Date(b.release_date || 0) - new Date(a.release_date || 0)
      );
    case "popularity":
    default:
      return arr.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  }
}

function Browse() {
  // Controlled input (what the user is typing) vs committed query (what we fetch)
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [genreId, setGenreId] = useState("");
  const [year, setYear] = useState("");
  const [sortBy, setSortBy] = useState("popularity");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);

  const { genres = [] } = useGenres();

  const {
    movies: pageData = [],
    isLoading,
    error,
    isFetching,
  } = useBrowseMovies({
    query,
    genreId,
    year,
    page,
  });

  // Reset items when filters change (except page)
  useEffect(() => {
    setItems([]);
    setPage(1);
  }, [query, genreId, year, sortBy]);

  // Append new page results
  useEffect(() => {
    if (pageData?.length) {
      setItems((prev) => sortMovies([...prev, ...pageData], sortBy));
    }
  }, [pageData, sortBy]);

  const handleLoadMore = () => setPage((p) => p + 1);

  const hasResults = items.length > 0;
  const showEmptyState = !isLoading && !isFetching && !error && !hasResults;

  return (
    <section className="px-4 md:px-8 lg:px-16 py-6 text-white min-h-screen bg-gray-900">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6">Browse Movies</h1>

        {/* Search Term + Button (fetch on click) */}
        <form
          className="mb-4 flex items-center gap-3 md:max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            setItems([]);
            setPage(1);
            setQuery(searchInput.trim());
          }}
        >
          <div className="flex-1">
            <label className="block text-sm text-gray-400 mb-2">
              Search Term:
            </label>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full px-4 py-3 rounded-lg bg-[#2a2a2a] border border-transparent focus:border-[#7950f2] outline-none"
              placeholder="Type a movie title..."
            />
          </div>
          <button
            type="submit"
            className="mt-7 cursor-pointer h-[44px] px-5 rounded-lg bg-[#7950f2] hover:bg-[#8372b8] text-white font-semibold"
          >
            Search
          </button>
        </form>

        {/* Filters */}
        <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 items-start">
          <select
            className="bg-[#2a2a2a] cursor-pointer rounded-lg px-3 py-2 border border-transparent focus:border-[#7950f2]"
            value={genreId}
            onChange={(e) => setGenreId(e.target.value)}
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Type the Year.."
            className="bg-[#2a2a2a] rounded-lg px-3 py-2 border border-transparent focus:border-[#7950f2]"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            min="1900"
            max="2100"
          />

          <select
            className="bg-[#2a2a2a] cursor-pointer rounded-lg px-3 py-2 border border-transparent focus:border-[#7950f2]"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Rating</option>
            <option value="latest">Sort: Latest</option>
          </select>
        </div>

        {/* Fallbacks */}
        {isLoading && page === 1 && (
          <div className="flex justify-center">
            <Spinner />
          </div>
        )}
        {error && (
          <div className="mt-6">
            <ErrorMessage message={error.message} />
          </div>
        )}
        {showEmptyState && (
          <p className="text-gray-400 mt-6">
            No movies found. Try different filters.
          </p>
        )}

        {/* Movies Grid */}
        {hasResults && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {items.map((movie) => (
              <MovieCard
                key={`${movie.id}-${movie.release_date}`}
                id={movie.id}
                title={movie.title}
                poster={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                rating={movie.vote_average}
                releaseDate={movie.release_date}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {hasResults && (
          <div className="flex justify-center mt-8">
            <button
              onClick={handleLoadMore}
              className="flex items-center cursor-pointer gap-2 px-4 py-2 rounded-lg bg-[#2a2a2a] hover:bg-[#333] border border-transparent focus:border-[#7950f2]"
            >
              {isFetching ? <SpinnerMini /> : null}
              <span>{isFetching ? "Loading..." : "Load More"}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default Browse;
