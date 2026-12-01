import { useState, useEffect } from "react";

const STORAGE_KEY = "rf_watchlist";

function readWatchlist() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

export function useWatchlistLocal() {
  const [watchlistMap, setWatchlistMap] = useState(readWatchlist);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlistMap));
  }, [watchlistMap]);

  const isInWatchlist = (id) => Boolean(watchlistMap[id]);

  const add = (movieSummary) => {
    setWatchlistMap((prev) => ({ ...prev, [movieSummary.id]: movieSummary }));
  };

  const remove = (id) => {
    setWatchlistMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const toggle = (movieSummary) => {
    if (isInWatchlist(movieSummary.id)) remove(movieSummary.id);
    else add(movieSummary);
  };

  return { isInWatchlist, add, remove, toggle, watchlistMap };
}
