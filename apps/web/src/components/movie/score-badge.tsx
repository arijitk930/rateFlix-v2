import { cn } from "@/lib/utils";
import { formatScore, scoreColor } from "@/lib/score";

/**
 * A score in its spectrum colour. `variant="dot"` for dense lists, "pill" on
 * posters, "solid" for the signed-in user's own rating.
 */
export function ScoreBadge({
  score,
  variant = "pill",
  label,
  className,
}: {
  score: number | null | undefined;
  variant?: "pill" | "dot" | "solid";
  label?: string;
  className?: string;
}) {
  const color = scoreColor(score);
  const text = Number.isInteger(score) && variant === "solid" ? String(score) : formatScore(score);

  if (variant === "dot") {
    return (
      <span
        className={cn("tabular inline-flex items-center gap-1.5 text-sm font-semibold", className)}
      >
        <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
        <span style={{ color }}>{text}</span>
        {label && <span className="sr-only">{label}</span>}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "tabular inline-flex h-6 min-w-9 items-center justify-center gap-1 rounded-full px-2 text-xs font-bold",
        variant === "pill" && "bg-black/55 text-white ring-1 ring-white/10 backdrop-blur-md",
        variant === "solid" && "text-[var(--score-ink)]",
        className,
      )}
      style={variant === "solid" ? { background: color } : undefined}
      aria-label={label ? `${label}: ${text}` : undefined}
    >
      {variant === "pill" && (
        <span aria-hidden className="size-1.5 rounded-full" style={{ background: color }} />
      )}
      {text}
    </span>
  );
}
