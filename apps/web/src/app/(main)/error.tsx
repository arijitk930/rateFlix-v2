"use client";

import { useEffect } from "react";

export default function MainError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-[1400px] px-5 pb-24 pt-36 md:px-10">
      <h1 className="font-display text-5xl md:text-6xl">This page didn&apos;t load.</h1>
      <p className="text-muted-foreground mt-4 max-w-md">
        RateFlix couldn&apos;t reach the film data just now. It&apos;s usually brief, so try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="bg-foreground text-background mt-8 inline-flex h-11 items-center rounded-full px-6 font-semibold"
      >
        Try again
      </button>
    </div>
  );
}
