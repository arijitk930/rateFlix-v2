"use client";

import { Heart } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { useLikeReview, useRequireAuth } from "@/features/social/hooks";
import { cn } from "@/lib/utils";

/** Optimistic like toggle with a small burst when liking. */
export function LikeButton({
  reviewId,
  initialLiked,
  initialCount,
  disabled,
}: {
  reviewId: string;
  initialLiked: boolean;
  initialCount: number;
  disabled?: boolean;
}) {
  const [state, setState] = useState({ liked: initialLiked, count: initialCount });
  const requireAuth = useRequireAuth();
  const like = useLikeReview(reviewId);
  const reduceMotion = useReducedMotion();

  function toggle() {
    if (!requireAuth()) return;
    const next = !state.liked;
    const previous = state;
    setState({ liked: next, count: state.count + (next ? 1 : -1) });
    like.mutate(next, {
      onSuccess: (data) => setState({ liked: data.liked, count: data.likeCount }),
      onError: () => setState(previous),
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      aria-pressed={state.liked}
      aria-label={state.liked ? "Unlike review" : "Like review"}
      title={disabled ? "You can't like your own review" : undefined}
      className={cn(
        "tabular inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm transition-colors disabled:cursor-default disabled:opacity-60",
        state.liked
          ? "text-[var(--score-6)]"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <motion.span
        key={String(state.liked)}
        initial={reduceMotion || !state.liked ? false : { scale: 0.4 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 600, damping: 14 }}
        className="inline-flex"
      >
        <Heart className={cn("size-4", state.liked && "fill-current")} />
      </motion.span>
      {state.count}
    </button>
  );
}
