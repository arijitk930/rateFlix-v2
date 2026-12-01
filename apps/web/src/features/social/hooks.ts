"use client";

import type {
  CreateReviewInput,
  CursorPage,
  FeedItem,
  MyMovieBadges,
  MyMovieState,
  RateMovieResponse,
  Recommendations,
  Review,
  UpdateReviewInput,
  WatchlistItem,
} from "@rateflix/shared";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useMe } from "@/features/auth/use-auth";
import { refreshMovieCache, refreshUserCache } from "@/lib/actions";
import { api } from "@/lib/api/client";
import { ApiRequestError } from "@/lib/api/errors";
import { qk } from "@/lib/query-keys";

/** Send signed-out users to sign in (returning here afterwards). Returns true if signed in. */
export function useRequireAuth() {
  const { data: me } = useMe();
  const router = useRouter();
  const pathname = usePathname();
  return () => {
    if (me) return true;
    toast("Sign in to do that", {
      action: {
        label: "Sign in",
        onClick: () => router.push(`/login?next=${encodeURIComponent(pathname)}`),
      },
    });
    return false;
  };
}

function errorToast(error: unknown) {
  toast.error(
    error instanceof ApiRequestError ? error.message : "Something went wrong. Try again.",
  );
}

// ───────────────────────────── Personal state ─────────────────────────────

export function useMyMovie(movieId: number) {
  const { data: me } = useMe();
  return useQuery({
    queryKey: qk.myMovie(movieId),
    queryFn: async () => (await api.get<MyMovieState>(`/me/movies/${movieId}`)).data,
    enabled: Boolean(me),
  });
}

export function useBadges(ids: number[]) {
  const { data: me } = useMe();
  return useQuery({
    queryKey: qk.badges(ids),
    queryFn: async () =>
      (await api.get<MyMovieBadges>("/me/movies", { params: { ids: ids.join(",") } })).data,
    enabled: Boolean(me) && ids.length > 0,
    staleTime: 30_000,
  });
}

// ──────────────────────────────── Ratings ────────────────────────────────

export function useRateMovie(movieId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (score: number) =>
      (await api.put<RateMovieResponse>(`/movies/${movieId}/rating`, { score })).data,
    onMutate: async (score) => {
      await client.cancelQueries({ queryKey: qk.myMovie(movieId) });
      const previous = client.getQueryData<MyMovieState>(qk.myMovie(movieId));
      client.setQueryData<MyMovieState>(qk.myMovie(movieId), (state) =>
        state
          ? {
              ...state,
              rating: {
                score,
                watchedOn: state.rating?.watchedOn ?? null,
                updatedAt: new Date().toISOString(),
              },
            }
          : state,
      );
      return { previous };
    },
    onError: (error, _score, context) => {
      client.setQueryData(qk.myMovie(movieId), context?.previous);
      errorToast(error);
    },
    onSuccess: (data) => {
      client.setQueryData<MyMovieState>(qk.myMovie(movieId), (state) =>
        state ? { ...state, rating: data.rating } : state,
      );
      client.invalidateQueries({ queryKey: qk.badgesAll });
      client.invalidateQueries({ queryKey: qk.recommendations });
      // Expire the cached movie so the community score updates on screen.
      void refreshMovieCache(movieId);
    },
  });
}

export function useRemoveRating(movieId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.delete(`/movies/${movieId}/rating`)).data,
    onSuccess: () => {
      client.setQueryData<MyMovieState>(qk.myMovie(movieId), (state) =>
        state ? { ...state, rating: null } : state,
      );
      client.invalidateQueries({ queryKey: qk.badgesAll });
      void refreshMovieCache(movieId);
      toast("Rating removed");
    },
    onError: errorToast,
  });
}

// ─────────────────────────────── Watchlist ───────────────────────────────

export function useToggleWatchlist(movieId: number, title?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (add: boolean) =>
      add ? api.put(`/me/watchlist/${movieId}`) : api.delete(`/me/watchlist/${movieId}`),
    onMutate: async (add) => {
      await client.cancelQueries({ queryKey: qk.myMovie(movieId) });
      const previous = client.getQueryData<MyMovieState>(qk.myMovie(movieId));
      client.setQueryData<MyMovieState>(qk.myMovie(movieId), (state) =>
        state ? { ...state, inWatchlist: add } : state,
      );
      return { previous };
    },
    onError: (error, _add, context) => {
      client.setQueryData(qk.myMovie(movieId), context?.previous);
      errorToast(error);
    },
    onSuccess: (_data, add) => {
      toast(
        add
          ? `Added ${title ?? "it"} to your watchlist`
          : `Removed ${title ?? "it"} from your watchlist`,
      );
      client.invalidateQueries({ queryKey: qk.watchlist });
      client.invalidateQueries({ queryKey: qk.badgesAll });
    },
  });
}

export function useWatchlist() {
  return useInfiniteQuery({
    queryKey: qk.watchlist,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<CursorPage<WatchlistItem>>("/me/watchlist", {
          params: { cursor: pageParam, limit: 24 },
        })
      ).data,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

// ──────────────────────────────── Reviews ────────────────────────────────

export function useMovieReviews(
  movieId: number,
  sort: "recent" | "top",
  initial?: CursorPage<Review>,
) {
  return useInfiniteQuery({
    queryKey: qk.movieReviews(movieId, sort),
    queryFn: async ({ pageParam }) =>
      (
        await api.get<CursorPage<Review>>(`/movies/${movieId}/reviews`, {
          params: { sort, cursor: pageParam, limit: 10 },
        })
      ).data,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    ...(initial && { initialData: { pages: [initial], pageParams: [undefined] } }),
    staleTime: 15_000,
  });
}

function useReviewInvalidation(movieId: number) {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: qk.myMovie(movieId) });
    client.invalidateQueries({ queryKey: ["reviews", "movie", movieId] });
    void refreshMovieCache(movieId);
  };
}

export function useCreateReview(movieId: number) {
  const invalidate = useReviewInvalidation(movieId);
  return useMutation({
    mutationFn: async (input: CreateReviewInput) =>
      (await api.post<Review>(`/movies/${movieId}/reviews`, input)).data,
    onSuccess: () => {
      toast("Review published");
      invalidate();
    },
  });
}

export function useUpdateReview(movieId: number, reviewId: string) {
  const invalidate = useReviewInvalidation(movieId);
  return useMutation({
    mutationFn: async (input: UpdateReviewInput) =>
      (await api.patch<Review>(`/reviews/${reviewId}`, input)).data,
    onSuccess: () => {
      toast("Review updated");
      invalidate();
    },
  });
}

export function useDeleteReview(movieId: number) {
  const invalidate = useReviewInvalidation(movieId);
  return useMutation({
    mutationFn: async (reviewId: string) => api.delete(`/reviews/${reviewId}`),
    onSuccess: () => {
      toast("Review deleted");
      invalidate();
    },
    onError: errorToast,
  });
}

/** Like state lives in the card; the server is the source of truth for the count. */
export function useLikeReview(reviewId: string) {
  return useMutation({
    mutationFn: async (liked: boolean) =>
      (liked
        ? await api.post<{ liked: boolean; likeCount: number }>(`/reviews/${reviewId}/like`)
        : await api.delete<{ liked: boolean; likeCount: number }>(`/reviews/${reviewId}/like`)
      ).data,
    onError: errorToast,
  });
}

// ─────────────────────────────── People ───────────────────────────────

export function useFollow(username: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (follow: boolean) =>
      follow ? api.post(`/users/${username}/follow`) : api.delete(`/users/${username}/follow`),
    onSuccess: (_data, follow) => {
      toast(follow ? `Following @${username}` : `Unfollowed @${username}`);
      client.invalidateQueries({ queryKey: qk.profile(username) });
      client.invalidateQueries({ queryKey: qk.feed });
      void refreshUserCache(username);
    },
    onError: errorToast,
  });
}

export function useFeed() {
  return useInfiniteQuery({
    queryKey: qk.feed,
    queryFn: async ({ pageParam }) =>
      (await api.get<CursorPage<FeedItem>>("/feed", { params: { cursor: pageParam, limit: 20 } }))
        .data,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useRecommendations() {
  const { data: me } = useMe();
  return useQuery({
    queryKey: qk.recommendations,
    queryFn: async () => (await api.get<Recommendations>("/me/recommendations")).data,
    enabled: Boolean(me),
    staleTime: 10 * 60_000,
  });
}
