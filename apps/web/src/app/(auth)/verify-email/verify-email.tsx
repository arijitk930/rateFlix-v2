"use client";

import type { AuthResponse } from "@rateflix/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api/client";
import { ApiRequestError } from "@/lib/api/errors";
import { qk } from "@/lib/query-keys";

/** Confirms the email as soon as the page opens. Tokens are single-use, so never retry. */
export function VerifyEmail() {
  const token = useSearchParams().get("token");
  const client = useQueryClient();

  const verification = useQuery({
    queryKey: ["verify-email", token],
    queryFn: async () => {
      const { data } = await api.post<AuthResponse>("/auth/verify-email", { token });
      client.invalidateQueries({ queryKey: qk.me });
      return data.user;
    },
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  if (!token) {
    return (
      <p className="text-destructive">
        This link is incomplete. Open the latest email we sent you.
      </p>
    );
  }
  if (verification.isPending) {
    return <p className="text-muted-foreground">Confirming your email…</p>;
  }
  if (verification.isError) {
    const message =
      verification.error instanceof ApiRequestError
        ? verification.error.message
        : "Something went wrong. Try again.";
    return (
      <div className="space-y-4">
        <p className="text-destructive">{message}</p>
        <p className="text-muted-foreground text-sm">
          You can send a new link from Settings once you&apos;re signed in.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <p className="text-lg">Thanks, {verification.data.displayName}. Your email is confirmed.</p>
      <Link
        href="/"
        className="bg-foreground text-background inline-flex h-11 items-center rounded-full px-6 font-semibold"
      >
        Start rating films
      </Link>
    </div>
  );
}
