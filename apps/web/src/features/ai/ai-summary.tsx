"use client";

import { Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAiSummary } from "./hooks";

/**
 * "What reviewers think": an AI summary of the film's reviews. Hidden when AI
 * is unavailable or fails, so it never leaves a broken box on the page.
 */
export function AiSummary({ movieId }: { movieId: number }) {
  const { data, isPending, isError } = useAiSummary(movieId);

  if (isError || data?.status === "unavailable") return null;

  if (data?.status === "not_enough_reviews") {
    const remaining = data.needed - data.reviewCount;
    return (
      <p className="text-muted-foreground flex items-center gap-2 text-sm">
        <Sparkles className="size-4" aria-hidden />
        An AI summary of what people think appears after {remaining} more{" "}
        {remaining === 1 ? "review" : "reviews"}.
      </p>
    );
  }

  return (
    <section
      aria-labelledby="ai-summary-heading"
      className="border-border bg-card/50 relative overflow-hidden rounded-[var(--radius-2xl)] border p-5 md:p-7"
    >
      <h2
        id="ai-summary-heading"
        className="text-muted-foreground flex items-center gap-2 text-sm font-medium"
      >
        <Sparkles className="size-4" aria-hidden />
        What reviewers think
      </h2>

      <AnimatePresence mode="wait" initial={false}>
        {isPending || !data ? (
          <motion.div key="loading" exit={{ opacity: 0 }} className="mt-4 space-y-3">
            <p className="text-muted-foreground text-sm">Reading the reviews…</p>
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-4/5" />
          </motion.div>
        ) : (
          <motion.div
            key="ready"
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="font-display mt-4 text-balance text-2xl leading-snug md:text-3xl">
              {data.summary}
            </p>
            {(data.praised.length > 0 || data.criticized.length > 0) && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Common points">
                {data.praised.map((point) => (
                  <Point key={`p-${point}`} icon={<ThumbsUp className="size-3.5" />} label="Liked">
                    {point}
                  </Point>
                ))}
                {data.criticized.map((point) => (
                  <Point
                    key={`c-${point}`}
                    icon={<ThumbsDown className="size-3.5" />}
                    label="Disliked"
                    muted
                  >
                    {point}
                  </Point>
                ))}
              </ul>
            )}
            <p className="text-muted-foreground mt-5 text-xs">
              Written by AI from {data.basedOn} {data.basedOn === 1 ? "review" : "reviews"} (spoiler
              reviews left out). Read the reviews below for the full picture.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Point({
  icon,
  label,
  muted,
  children,
}: {
  icon: ReactNode;
  label: string;
  muted?: boolean;
  children: string;
}) {
  return (
    <li
      className={
        muted
          ? "border-border text-muted-foreground inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm"
          : "bg-foreground/[0.07] inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm"
      }
    >
      <span aria-hidden>{icon}</span>
      <span className="sr-only">{label}: </span>
      {children}
    </li>
  );
}
