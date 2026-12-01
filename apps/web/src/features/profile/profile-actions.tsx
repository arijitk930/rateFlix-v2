"use client";

import type { PublicProfile } from "@rateflix/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useMe } from "@/features/auth/use-auth";
import { useFollow, useRequireAuth } from "@/features/social/hooks";
import { api } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

/**
 * Follow / Edit profile. The page is rendered anonymously (cacheable); this
 * asks the API for the viewer-specific bits (isMe, isFollowing) in the browser.
 */
export function ProfileActions({ username }: { username: string }) {
  const { data: me } = useMe();
  const requireAuth = useRequireAuth();
  const follow = useFollow(username);
  const [hovering, setHovering] = useState(false);

  const viewerProfile = useQuery({
    queryKey: qk.profile(username),
    queryFn: async () => (await api.get<PublicProfile>(`/users/${username}`)).data,
    enabled: Boolean(me),
  });

  if (me === undefined || (me && viewerProfile.isPending)) {
    return <span className="bg-muted h-11 w-32 animate-pulse rounded-full" aria-hidden />;
  }

  if (me && viewerProfile.data?.isMe) {
    return (
      <Link
        href="/settings"
        className="border-border hover:bg-muted inline-flex h-11 items-center rounded-full border px-5 font-medium transition-colors"
      >
        Edit profile
      </Link>
    );
  }

  const following = Boolean(viewerProfile.data?.isFollowing);
  const showUnfollow = following && hovering;

  return (
    <button
      type="button"
      disabled={follow.isPending}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onClick={() => requireAuth() && follow.mutate(!following)}
      aria-pressed={following}
      className={cn(
        "inline-flex h-11 min-w-32 items-center justify-center rounded-full px-6 font-semibold transition-all duration-300",
        following
          ? showUnfollow
            ? "border-destructive/40 bg-destructive/10 text-destructive border"
            : "border-border text-foreground border bg-transparent"
          : "bg-foreground text-background hover:scale-[1.03]",
      )}
    >
      {following ? (showUnfollow ? "Unfollow" : "Following") : "Follow"}
    </button>
  );
}
