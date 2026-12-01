"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { SCORE_WORDS } from "@/lib/score";
import { cn } from "@/lib/utils";

const SCORES = Array.from({ length: 10 }, (_, i) => i + 1);

/**
 * The 1–10 rating control: ten segments that light up in their spectrum
 * colour up to the hovered/selected score. A radio group underneath, so it
 * works with arrow keys and screen readers.
 */
export function RatingScale({
  value,
  onChange,
  disabled,
  size = "lg",
  className,
}: {
  value: number | null;
  onChange?: (score: number) => void;
  disabled?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const groupRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const shown = hover ?? value;

  function select(score: number) {
    if (!disabled) onChange?.(score);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = value ?? 0;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowUp"
        ? Math.min(10, current + 1)
        : event.key === "ArrowLeft" || event.key === "ArrowDown"
          ? Math.max(1, current - 1)
          : event.key === "Home"
            ? 1
            : event.key === "End"
              ? 10
              : null;
    if (next === null) return;
    event.preventDefault();
    select(next);
    groupRef.current?.querySelector<HTMLElement>(`[data-score="${next}"]`)?.focus();
  }

  return (
    <div className={cn("w-full", className)}>
      <div className="mb-3 flex h-12 items-end justify-between gap-4">
        <div id={labelId} className="flex items-baseline gap-3" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={shown ?? "none"}
              initial={reduceMotion ? false : { y: 16, opacity: 0, filter: "blur(4px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
              exit={reduceMotion ? undefined : { y: -16, opacity: 0, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className={cn("font-display tabular", size === "lg" ? "text-5xl" : "text-4xl")}
              style={{ color: shown ? `var(--score-${shown})` : "var(--muted-foreground)" }}
            >
              {shown ?? "–"}
            </motion.span>
          </AnimatePresence>
          <span className="text-muted-foreground text-sm">
            {shown ? SCORE_WORDS[shown] : "Not rated yet"}
          </span>
        </div>
      </div>

      <div
        ref={groupRef}
        role="radiogroup"
        aria-labelledby={labelId}
        aria-disabled={disabled}
        onKeyDown={onKeyDown}
        onPointerLeave={() => setHover(null)}
        className={cn(
          "grid grid-cols-10 gap-1",
          size === "lg" ? "h-12" : "h-10",
          disabled && "opacity-60",
        )}
      >
        {SCORES.map((score) => {
          const lit = shown !== null && score <= shown;
          const checked = value === score;
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={`${score} out of 10, ${SCORE_WORDS[score]}`}
              data-score={score}
              tabIndex={checked || (value === null && score === 1) ? 0 : -1}
              disabled={disabled}
              onPointerEnter={() => !disabled && setHover(score)}
              onFocus={() => setHover(null)}
              onClick={() => select(score)}
              className="group/seg bg-muted relative overflow-hidden rounded-[7px] outline-offset-2 first:rounded-l-xl last:rounded-r-xl"
            >
              <motion.span
                aria-hidden
                className="absolute inset-0 origin-bottom"
                style={{ background: `var(--score-${score})` }}
                initial={false}
                animate={{ scaleY: lit ? 1 : 0, opacity: lit ? 1 : 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        type: "spring",
                        stiffness: 520,
                        damping: 30,
                        delay: lit ? score * 0.012 : 0,
                      }
                }
              />
              <span
                className={cn(
                  "tabular relative text-xs font-semibold transition-colors",
                  lit
                    ? "text-[var(--score-ink)]"
                    : "text-muted-foreground group-hover/seg:text-foreground",
                )}
              >
                {score}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
