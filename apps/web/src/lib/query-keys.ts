/** Every React Query key in one place, so invalidation stays consistent. */
export const qk = {
  me: ["me"] as const,
  myMovie: (id: number) => ["me", "movie", id] as const,
  badges: (ids: number[]) => ["me", "badges", [...ids].sort((a, b) => a - b).join(",")] as const,
  badgesAll: ["me", "badges"] as const,
  watchlist: ["me", "watchlist"] as const,
  recommendations: ["me", "recommendations"] as const,
  feed: ["me", "feed"] as const,
  search: (q: string) => ["search", q] as const,
  discover: (params: object) => ["discover", params] as const,
  movieReviews: (id: number, sort: string) => ["reviews", "movie", id, sort] as const,
  profile: (username: string) => ["profile", username] as const,
  connections: (username: string, kind: "followers" | "following") =>
    ["profile", username, kind] as const,
  userRatings: (username: string) => ["profile", username, "ratings"] as const,
  userReviews: (username: string) => ["profile", username, "reviews"] as const,
};
