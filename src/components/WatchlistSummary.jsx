import React from "react";

function average(arr) {
  if (!arr?.length) return 0;
  return arr.reduce((acc, n) => acc + (Number(n) || 0), 0) / arr.length;
}

export function WatchlistSummary({ movies }) {
  const count = movies?.length || 0;
  const avgRating = average(movies?.map((m) => m.vote_average)).toFixed(1);
  const years = movies
    ?.map((m) =>
      m.release_date ? Number(String(m.release_date).slice(0, 4)) : null
    )
    .filter(Boolean);
  const minYear = years.length ? Math.min(...years) : null;
  const maxYear = years.length ? Math.max(...years) : null;

  return (
    <div className="mb-6 rounded-xl border border-gray-700 bg-[#141414] p-4 md:p-6 text-white">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="text-xl md:text-2xl font-semibold">Your Watchlist</h2>
        <div className="flex items-center gap-4 text-sm md:text-base">
          <div className="flex items-center gap-2">
            <span className="text-gray-400">#</span>
            <span className="text-gray-200">{count} movies</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-yellow-400">⭐</span>
            <span className="text-gray-200">{avgRating}/10 avg</span>
          </div>
          {minYear && maxYear && (
            <div className="flex items-center gap-2">
              <span className="text-gray-400">📅</span>
              <span className="text-gray-200">
                {minYear === maxYear ? minYear : `${minYear}–${maxYear}`}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WatchlistSummary;
