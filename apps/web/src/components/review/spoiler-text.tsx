"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Review body; spoilers stay blurred until the reader chooses to reveal them. */
export function SpoilerText({
  body,
  hasSpoilers,
  clamp,
}: {
  body: string;
  hasSpoilers: boolean;
  clamp?: boolean;
}) {
  const [revealed, setRevealed] = useState(!hasSpoilers);
  return (
    <div className="relative">
      <p
        className={cn(
          "text-foreground/85 whitespace-pre-line leading-relaxed transition-[filter] duration-500",
          clamp && "line-clamp-5",
          !revealed && "select-none blur-[6px]",
        )}
        aria-hidden={!revealed}
      >
        {body}
      </p>
      {!revealed && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="border-border bg-background/80 hover:bg-muted absolute inset-0 m-auto h-9 w-fit rounded-full border px-4 text-sm font-medium backdrop-blur-md transition-colors"
        >
          Reveal spoilers
        </button>
      )}
    </div>
  );
}
