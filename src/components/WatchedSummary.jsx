import React from "react";
import { average } from "../utils/average";

export function WatchedSummary({ watched }) {
  const avgImdbRating = average(watched.map((movie) => movie.imdbRating));
  const avgUserRating = average(watched.map((movie) => movie.userRating));
  const avgRuntime = average(watched.map((movie) => movie.runtime));
  return (
    <div className="mb-6 rounded-xl border border-gray-700 bg-[#141414] p-4 md:p-6 text-white">
      <h2 className="text-xl md:text-2xl font-semibold mb-3">
        Movies you watched
      </h2>
      <div className="flex flex-wrap gap-4 md:gap-6 text-sm md:text-base">
        <p className="flex items-center gap-2">
          <span>#️⃣</span>
          <span>{watched.length} movies</span>
        </p>
        <p className="flex items-center gap-2">
          <span>⭐️</span>
          <span>{avgImdbRating.toFixed(1)}</span>
        </p>
        <p className="flex items-center gap-2">
          <span>🌟</span>
          <span>{avgUserRating.toFixed(1)}</span>
        </p>
        <p className="flex items-center gap-2">
          <span>⏳</span>
          <span>{avgRuntime} min</span>
        </p>
      </div>
    </div>
  );
}
