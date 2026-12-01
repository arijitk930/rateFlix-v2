import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Wordmark plus the score spectrum as the brand mark: ten bars, low to high,
 * the same colours a rating takes everywhere in the app.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("group flex items-end gap-2 rounded-md", className)}
      aria-label="RateFlix home"
    >
      <span aria-hidden className="flex h-5 items-end gap-[2px]">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            className="w-[3px] rounded-full transition-[height] duration-500 ease-[var(--ease-out-expo)] group-hover:!h-full"
            style={{
              height: `${30 + i * 7}%`,
              background: `var(--score-${i + 1})`,
              transitionDelay: `${i * 18}ms`,
            }}
          />
        ))}
      </span>
      <span className="font-display text-[1.6rem] leading-none">RateFlix</span>
    </Link>
  );
}
