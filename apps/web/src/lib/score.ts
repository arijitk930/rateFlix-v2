/** CSS colour for a score on the 1–10 spectrum (averages are rounded). */
export function scoreColor(score: number | null | undefined): string {
  if (score == null || Number.isNaN(score)) return "var(--muted-foreground)";
  const step = Math.min(10, Math.max(1, Math.round(score)));
  return `var(--score-${step})`;
}

export function formatScore(score: number | null | undefined): string {
  return score == null ? "–" : score.toFixed(1);
}

/** Words for each point on the scale, used for the rating control's label. */
export const SCORE_WORDS: Record<number, string> = {
  1: "Unwatchable",
  2: "Awful",
  3: "Bad",
  4: "Weak",
  5: "Passable",
  6: "Decent",
  7: "Good",
  8: "Great",
  9: "Superb",
  10: "Masterpiece",
};
