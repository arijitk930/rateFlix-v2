import { useState, useEffect } from "react";

const STORAGE_KEY = "rf_user_ratings";

function readRatings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

export function useUserRating(movieId) {
  const [ratings, setRatings] = useState(readRatings);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
  }, [ratings]);

  const rating = Number(ratings[movieId] || 0);
  const hasRated = rating > 0;

  const setRating = (value) => {
    setRatings((prev) => ({ ...prev, [movieId]: value }));
  };

  return { rating, setRating, hasRated };
}
