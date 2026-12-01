"use client";

import Link from "next/link";
import { useState } from "react";
import { RatingScale } from "@/components/movie/rating-scale";
import { Reveal } from "@/components/ui-extra/reveal";
import { MovieShelfClient } from "@/components/movie/movie-shelf-client";
import { useMe } from "@/features/auth/use-auth";
import { useRecommendations } from "@/features/social/hooks";

/**
 * Signed in: "Because you rated…" recommendations.
 * Signed out: a hands-on demo of the rating scale with an invitation to join.
 */
export function PersonalRow() {
  const { data: me } = useMe();
  // Render nothing while the session loads (it appears below the fold, so no visible jump).
  if (me === undefined) return null;
  return me ? <Recommended /> : <ScaleDemo />;
}

function Recommended() {
  const { data } = useRecommendations();
  if (!data || data.results.length === 0) return null;
  const seed = data.basedOn[0];
  const title = seed ? `Because you rated ${seed.title}` : "Start with what's trending";
  const description =
    data.basedOn.length > 1
      ? `Picked from what fans of ${data.basedOn.map((m) => m.title).join(", ")} also loved.`
      : data.basedOn.length === 0
        ? "Rate a few films you've seen and this row learns your taste."
        : undefined;
  return <MovieShelfClient title={title} description={description} movies={data.results} />;
}

function ScaleDemo() {
  const [score, setScore] = useState<number | null>(8);
  return (
    <Reveal className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
      <div className="border-border bg-card/60 grid gap-10 rounded-[var(--radius-3xl)] border p-6 md:grid-cols-[1fr_1.2fr] md:items-center md:p-12">
        <div>
          <h2 className="font-display text-balance text-5xl md:text-6xl">
            Ten points, no half stars.
          </h2>
          <p className="text-muted-foreground mt-4 max-w-md">
            Every film gets a score from 1 to 10, and every score has its colour. Rate what
            you&apos;ve watched, write about the ones that stayed with you, and follow people whose
            taste you trust.
          </p>
          <div className="mt-8 flex gap-3">
            <Link
              href="/register"
              className="bg-foreground text-background inline-flex h-11 items-center rounded-full px-6 font-semibold transition-transform hover:scale-[1.03]"
            >
              Create account
            </Link>
            <Link
              href="/login"
              className="text-muted-foreground hover:text-foreground inline-flex h-11 items-center rounded-full px-5"
            >
              Sign in
            </Link>
          </div>
        </div>
        <div className="bg-background/60 rounded-[var(--radius-2xl)] p-5 md:p-8">
          <p className="text-muted-foreground mb-6 text-sm">
            Try it: how would you rate the last film you saw?
          </p>
          <RatingScale value={score} onChange={setScore} />
        </div>
      </div>
    </Reveal>
  );
}
