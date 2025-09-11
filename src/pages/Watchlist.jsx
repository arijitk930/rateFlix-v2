import React from "react";
import MovieCard from "../components/MovieCard";
import { useWatchlistLocal } from "../hooks/useWatchlistLocal";
import WatchlistSummary from "../components/WatchlistSummary";

function Watchlist() {
  const { isInWatchlist, remove, watchlistMap } = useWatchlistLocal();
  const items = Object.values(watchlistMap || {});
  const ratingsMap = JSON.parse(
    localStorage.getItem("rf_user_ratings") || "{}"
  );

  return (
    <section className="px-4 md:px-8 lg:px-16 py-6 text-white min-h-screen bg-gray-900">
      <WatchlistSummary movies={items} />

      {!items.length && (
        <p className="text-gray-400">
          Your watchlist is empty. Add some movies from the details page.
        </p>
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {items.map((m) => (
            <div key={m.id} className="relative">
              <MovieCard
                id={m.id}
                title={m.title}
                poster={`https://image.tmdb.org/t/p/w500${m.poster_path}`}
                rating={Number(ratingsMap[m.id] ?? m.vote_average)}
                releaseDate={m.release_date}
              />
              {isInWatchlist(m.id) && (
                <button
                  onClick={() => remove(m.id)}
                  className="absolute top-2 cursor-pointer left-2 px-2 py-1 text-xs rounded bg-red-600 hover:bg-red-700"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Watchlist;
