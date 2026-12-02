"use client";

import { ShieldAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useSpoilerCheck } from "./hooks";

const MIN_LENGTH = 80;
const PAUSE_MS = 1500;

/**
 * While someone writes a review, check for spoilers once they pause typing,
 * and suggest the spoiler switch. Advisory only: it never blocks publishing,
 * and it stays silent if AI is unavailable.
 */
export function SpoilerHint({
  movieId,
  body,
  flagged,
  onFlag,
}: {
  movieId: number;
  body: string;
  flagged: boolean;
  onFlag: () => void;
}) {
  const [settled, setSettled] = useState(body.trim());
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setSettled(body.trim()), PAUSE_MS);
    return () => clearTimeout(id);
  }, [body]);

  const check = useSpoilerCheck(movieId, settled, !flagged && settled.length >= MIN_LENGTH);
  const show =
    !flagged &&
    check.data?.hasSpoilers === true &&
    dismissed !== settled &&
    settled === body.trim();

  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          role="status"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <div className="border-border bg-foreground/[0.05] flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm">
            <ShieldAlert className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <p className="min-w-0 flex-1">
              <span className="font-medium">This might spoil the film.</span>{" "}
              <span className="text-muted-foreground">{check.data?.reason}</span>
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={onFlag}
                className="bg-foreground text-background rounded-full px-3 py-1.5 text-xs font-semibold"
              >
                Mark as spoiler
              </button>
              <button
                type="button"
                onClick={() => setDismissed(settled)}
                className="text-muted-foreground hover:text-foreground rounded-full px-3 py-1.5 text-xs"
              >
                It&apos;s fine
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
