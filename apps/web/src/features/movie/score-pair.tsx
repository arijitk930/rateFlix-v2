import type { CommunityScore } from "@rateflix/shared";
import type { CSSProperties } from "react";
import { CountUp } from "@/components/ui-extra/count-up";
import { Reveal } from "@/components/ui-extra/reveal";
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
    <Reveal>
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
    </Reveal>
  );
}

function Score({ label, value, detail }: { label: string; value: number | null; detail: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd>
        {value === null ? (
          <span className="font-display tabular text-muted-foreground block text-7xl md:text-8xl">
            {formatScore(value)}
          </span>
        ) : (
          <CountUp
            value={value}
            decimals={1}
            className="font-display tabular block text-7xl md:text-8xl"
            style={{ color: scoreColor(value) }}
          />
        )}
        <span aria-hidden className="score-fill mt-3 flex h-1.5 gap-[3px]">
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={i}
              className="flex-1 origin-left rounded-full"
              style={
                {
                  "--n": i,
                  background:
                    value !== null && i < Math.round(value)
                      ? `var(--score-${i + 1})`
                      : "var(--muted)",
                } as CSSProperties
              }
            />
          ))}
        </span>
        <span className="text-muted-foreground mt-2 block text-sm">{detail}</span>
      </dd>
    </div>
  );
}
