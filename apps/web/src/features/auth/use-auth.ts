"use client";

import type { AuthResponse, LoginInput, MeUser, RegisterInput } from "@rateflix/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ApiRequestError } from "@/lib/api/errors";
import { qk } from "@/lib/query-keys";

/** The signed-in user, or null when signed out. undefined while loading. */
export function useMe() {
  return useQuery({
    queryKey: qk.me,
    queryFn: async (): Promise<MeUser | null> => {
      try {
        const { data } = await api.get<AuthResponse>("/auth/me");
        return data.user;
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 401) return null;
        throw err;
      }
    },
    staleTime: 5 * 60_000,
  });
}

function useSessionMutation<TInput>(request: (input: TInput) => Promise<AuthResponse>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: ({ user }) => {
      client.setQueryData(qk.me, user);
      // Personal data from a previous session must not linger.
      client.removeQueries({ queryKey: ["me"], predicate: (q) => q.queryKey.length > 1 });
    },
  });
}

export function useLogin() {
  return useSessionMutation(
    async (input: LoginInput) => (await api.post<AuthResponse>("/auth/login", input)).data,
  );
}

export function useRegister() {
  return useSessionMutation(
    async (input: RegisterInput) => (await api.post<AuthResponse>("/auth/register", input)).data,
  );
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSettled: () => {
      client.setQueryData(qk.me, null);
      client.removeQueries({ queryKey: ["me"], predicate: (q) => q.queryKey.length > 1 });
    },
  });
}
