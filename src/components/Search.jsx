import React, { useRef, useEffect, useState } from "react";
import { HiMagnifyingGlass } from "react-icons/hi2";
import { Link } from "react-router-dom";
import { useSearchMovies } from "../hooks/useSearchMovies";

export function Search({ query, setQuery }) {
  const inputEl = useRef(null);
  const [internalQuery, setInternalQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const effectiveQuery = query ?? internalQuery;
  const setEffectiveQuery = setQuery ?? setInternalQuery;

  const { movies = [], isLoading, error } = useSearchMovies(effectiveQuery);
  const showDropdown =
    isFocused &&
    effectiveQuery &&
    effectiveQuery.length >= 2 &&
    movies.length > 0;

  useEffect(() => {
    if (!setQuery) return; // Preserve original Enter-to-focus behavior only when external state is provided
    function callback(e) {
      if (document.activeElement === inputEl.current) return;
      if (e.code === "Enter") {
        inputEl.current.focus();
        setQuery("");
      }
    }
    document.addEventListener("keydown", callback);
    return () => document.removeEventListener("keydown", callback);
  }, [setQuery]);

  return (
    <div className="relative w-80">
      <div className="relative flex items-center">
        {/* Icon */}
        <HiMagnifyingGlass className="absolute left-3 text-gray-400 text-xl pointer-events-none" />

        {/* Input */}
        <input
          ref={inputEl}
          type="text"
          placeholder="Search movies..."
          value={effectiveQuery}
          onChange={(e) => setEffectiveQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 100)}
          className="w-full pl-10 pr-4 py-2 text-white text-base bg-[#2a2a2a] rounded-lg outline-none border border-transparent focus:border-[#7950f2] transition-all duration-300 placeholder-gray-500"
        />
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <ul className="absolute z-50 mt-2 w-full max-h-96 overflow-auto rounded-lg bg-[#1f1f1f] border border-gray-700 shadow-lg [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {movies.map((movie) => (
            <li key={movie.id} className="hover:bg-[#2a2a2a]">
              <Link
                to={`/movie/${movie.id}`}
                className="flex items-center gap-3 p-2"
              >
                <img
                  src={
                    movie.poster_path
                      ? `https://image.tmdb.org/t/p/w92${movie.poster_path}`
                      : `https://via.placeholder.com/92x138?text=No+Image`
                  }
                  alt={movie.title}
                  className="w-12 h-16 object-cover rounded"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{movie.title}</p>
                  <p className="text-xs text-gray-400">
                    ⭐ {Number(movie.vote_average || 0).toFixed(1)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
          {isLoading && (
            <li className="p-2 text-sm text-gray-400">Loading...</li>
          )}
          {error && (
            <li className="p-2 text-sm text-red-400">Error loading results</li>
          )}
        </ul>
      )}
    </div>
  );
}
