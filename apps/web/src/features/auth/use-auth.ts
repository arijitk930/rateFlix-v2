"use client";

import type {
  AuthResponse,
  LoginInput,
  MeUser,
  RegisterInput,
  RegisterResponse,
} from "@rateflix/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ApiRequestError } from "@/lib/api/errors";
import { qk } from "@/lib/query-keys";
import { useHydrated } from "@/lib/use-hydrated";

/**
 * The signed-in user: null when signed out, undefined while loading. Always
 * undefined until hydration finishes, so session-dependent UI renders the same
 * on the server and in the first client pass.
 */
export function useMe() {
  const hydrated = useHydrated();
  const query = useQuery({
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
  return { data: hydrated ? query.data : undefined, isError: query.isError };
}

function useSessionMutation<TInput, TResponse extends AuthResponse>(
  request: (input: TInput) => Promise<TResponse>,
) {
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
    async (input: RegisterInput) =>
      (await api.post<RegisterResponse>("/auth/register", input)).data,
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
