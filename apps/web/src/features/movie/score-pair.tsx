import type { CommunityScore } from "@rateflix/shared";
import { compactNumber } from "@/lib/format";
import { formatScore, scoreColor } from "@/lib/score";

/**
 * TMDB's score beside the RateFlix community score, as large numerals in
 * their spectrum colours. The bars underneath show where each sits on 1–10.
 */
export function ScorePair({
  tmdb,
  tmdbVotes,
  community,
}: {
  tmdb: number;
  tmdbVotes: number;
  community: CommunityScore;
}) {
  return (
    <dl className="grid max-w-xl grid-cols-2 gap-6">
      <Score
        label="TMDB"
        value={tmdbVotes > 0 ? tmdb : null}
        detail={`${compactNumber(tmdbVotes)} votes`}
      />
      <Score
        label="RateFlix"
        value={community.average}
        detail={
          community.count === 0
            ? "No ratings yet"
            : `${community.count} ${community.count === 1 ? "rating" : "ratings"}`
        }
      />
    </dl>
  );
}

function Score({ label, value, detail }: { label: string; value: number | null; detail: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd>
        <span
          className="font-display tabular block text-7xl md:text-8xl"
          style={{ color: scoreColor(value) }}
        >
          {formatScore(value)}
        </span>
        <span aria-hidden className="mt-3 flex h-1.5 gap-[3px]">
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={i}
              className="flex-1 rounded-full"
              style={{
                background:
                  value !== null && i < Math.round(value)
                    ? `var(--score-${i + 1})`
                    : "var(--muted)",
              }}
            />
          ))}
        </span>
        <span className="text-muted-foreground mt-2 block text-sm">{detail}</span>
      </dd>
    </div>
  );
}
