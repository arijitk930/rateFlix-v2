"use client";

import { ArrowUp, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import { useState, type FormEvent } from "react";
import { MovieGrid, MovieGridSkeleton } from "@/components/movie/movie-grid";
import { ApiRequestError } from "@/lib/api/errors";
import { useAiDiscover } from "./hooks";

const EXAMPLES = [
  "Cosy 90s romantic comedies",
  "Mind-bending sci-fi like Inception",
  "The best horror films of the last few years",
  "Feel-good animated movies for a rainy day",
];

const SORT_WORDS = {
  popularity: "Most popular",
  rating: "Highest rated",
  latest: "Newest",
} as const;

/** Describe a mood in plain words; the AI turns it into filters, TMDB supplies the films. */
export function AskView() {
  const [q, setQ] = useQueryState(
    "q",
    parseAsString.withDefault("").withOptions({ history: "push" }),
  );
  const [input, setInput] = useState(q);
  const result = useAiDiscover(q);

  function submit(event?: FormEvent, value = input) {
    event?.preventDefault();
    const prompt = value.trim();
    if (prompt.length < 3) return;
    setInput(prompt);
    void setQ(prompt);
  }

  const interpretation = result.data?.interpretation;
  const error =
    result.error instanceof ApiRequestError && result.error.code === "AI_DISABLED"
      ? "Asking in plain words isn't switched on for this site."
      : result.error instanceof ApiRequestError
        ? result.error.message
        : result.isError
          ? "That didn't work. Try again in a moment."
          : null;

  return (
    <div className="space-y-10">
      <form onSubmit={submit} className="relative">
        <label htmlFor="ask-input" className="sr-only">
          Describe what you&apos;re in the mood for
        </label>
        <Sparkles
          className="text-muted-foreground pointer-events-none absolute left-6 top-1/2 size-5 -translate-y-1/2"
          aria-hidden
        />
        <input
          id="ask-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={300}
          autoFocus
          placeholder="Describe what you're in the mood for"
          className="border-border bg-card/60 focus:border-foreground/30 placeholder:text-muted-foreground/60 h-16 w-full rounded-full border pl-14 pr-16 text-lg outline-none transition-colors"
        />
        <button
          type="submit"
          aria-label="Ask"
          disabled={input.trim().length < 3 || result.isFetching}
          className="bg-foreground text-background absolute right-2.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full transition-transform hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
        >
          <ArrowUp className="size-5" />
        </button>
      </form>

      {!q && (
        <div>
          <p className="text-muted-foreground mb-3 text-sm">Try one of these</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => submit(undefined, example)}
                className="border-border hover:bg-muted rounded-full border px-4 py-2 text-sm transition-colors"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      )}

      {q && result.isFetching && (
        <div className="space-y-6">
          <p className="text-muted-foreground flex items-center gap-2" aria-live="polite">
            <Sparkles className="size-4 animate-pulse" aria-hidden />
            Finding films for “{q}”…
          </p>
          <MovieGridSkeleton count={12} />
        </div>
      )}

      {q && !result.isFetching && error && (
        <p className="border-border text-muted-foreground rounded-[var(--radius-2xl)] border p-6">
          {error}{" "}
          <Link href="/browse" className="text-foreground underline underline-offset-4">
            Browse with filters instead
          </Link>
        </p>
      )}

      <AnimatePresence mode="wait">
        {q && !result.isFetching && interpretation && result.data && (
          <motion.div
            key={q}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8"
          >
            <div>
              <h2 className="font-display text-balance text-4xl md:text-5xl">
                {interpretation.label}
              </h2>
              <ul
                className="mt-4 flex flex-wrap gap-2 text-sm"
                aria-label="How we read your request"
              >
                {interpretation.similarTo && (
                  <li className="bg-foreground/[0.07] rounded-full px-3 py-1.5">
                    Like{" "}
                    <Link
                      href={`/movie/${interpretation.similarTo.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {interpretation.similarTo.title}
                    </Link>
                  </li>
                )}
                {interpretation.genres.map((g) => (
                  <li key={g.id} className="bg-foreground/[0.07] rounded-full px-3 py-1.5">
                    {g.name}
                  </li>
                ))}
                {(interpretation.yearFrom || interpretation.yearTo) && (
                  <li className="bg-foreground/[0.07] tabular rounded-full px-3 py-1.5">
                    {interpretation.yearFrom && interpretation.yearTo
                      ? `${interpretation.yearFrom} to ${interpretation.yearTo}`
                      : interpretation.yearFrom
                        ? `From ${interpretation.yearFrom}`
                        : `Up to ${interpretation.yearTo}`}
                  </li>
                )}
                {!interpretation.similarTo && (
                  <li className="bg-foreground/[0.07] rounded-full px-3 py-1.5">
                    {SORT_WORDS[interpretation.sort]}
                  </li>
                )}
              </ul>
            </div>
            {result.data.results.length === 0 ? (
              <p className="text-muted-foreground">
                Nothing matched that combination. Try describing it a little more loosely.
              </p>
            ) : (
              <MovieGrid
                pages={[result.data.results]}
                hasMore={false}
                loadingMore={false}
                onLoadMore={() => {}}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
