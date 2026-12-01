"use client";

import type { UserStats } from "@rateflix/shared";
import { format, parse } from "date-fns";
import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatScore, SCORE_WORDS, scoreColor } from "@/lib/score";

/*
 * Chart rules (see the dataviz guidance):
 * - The score spectrum appears only on the distribution, where it repeats the
 *   x-axis label (never colour alone). Genres and activity aren't ratings, so
 *   they use a neutral ink.
 * - Thin bars, 4px rounded data ends, horizontal grid only, text in text tokens.
 * - Every chart has a hover tooltip and a screen-reader table.
 */

const AXIS = { fill: "var(--muted-foreground)", fontSize: 12 };
const NEUTRAL = "color-mix(in oklab, var(--foreground) 62%, transparent)";

export function ProfileCharts({ stats }: { stats: UserStats }) {
  const total = stats.distribution.reduce((sum, d) => sum + d.count, 0);
  if (total === 0) {
    return (
      <p className="border-border text-muted-foreground rounded-[var(--radius-2xl)] border border-dashed p-8">
        Stats appear after the first few ratings.
      </p>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Panel
        title="How they rate"
        aside={
          <span className="text-muted-foreground text-sm">
            Average{" "}
            <span
              className="font-display tabular text-2xl"
              style={{ color: scoreColor(stats.averageScore) }}
            >
              {formatScore(stats.averageScore)}
            </span>
          </span>
        }
      >
        <ChartFrame height={220}>
          <BarChart
            data={stats.distribution}
            margin={{ top: 8, right: 4, bottom: 0, left: -24 }}
            barCategoryGap={3}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
            <XAxis dataKey="score" tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width={48} />
            <Tooltip
              cursor={{ fill: "var(--foreground)", fillOpacity: 0.05 }}
              content={(props) => (
                <ChartTooltip
                  {...props}
                  render={(row: { score: number; count: number }) => (
                    <>
                      <TooltipTitle swatch={scoreColor(row.score)}>
                        Scored {row.score}, {SCORE_WORDS[row.score]}
                      </TooltipTitle>
                      <TooltipValue>{plural(row.count, "film")}</TooltipValue>
                    </>
                  )}
                />
              )}
            />
            <Bar
              dataKey="count"
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
              isAnimationActive
              animationDuration={700}
            >
              {stats.distribution.map((d) => (
                <Cell key={d.score} fill={scoreColor(d.score)} />
              ))}
            </Bar>
          </BarChart>
        </ChartFrame>
        <SrTable
          caption="Number of films given each score"
          head={["Score", "Films"]}
          rows={stats.distribution.map((d) => [String(d.score), String(d.count)])}
        />
      </Panel>

      <Panel title="Favourite genres">
        {stats.topGenres.length === 0 ? (
          <p className="text-muted-foreground text-sm">Not enough data yet.</p>
        ) : (
          <>
            <ChartFrame height={Math.max(160, stats.topGenres.length * 30)}>
              <BarChart
                layout="vertical"
                data={stats.topGenres}
                margin={{ top: 0, right: 28, bottom: 0, left: 0 }}
                barCategoryGap={4}
              >
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ ...AXIS, fill: "var(--foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={96}
                />
                <Tooltip
                  cursor={{ fill: "var(--foreground)", fillOpacity: 0.05 }}
                  content={(props) => (
                    <ChartTooltip
                      {...props}
                      render={(row: { name: string; count: number }) => (
                        <>
                          <TooltipTitle>{row.name}</TooltipTitle>
                          <TooltipValue>{plural(row.count, "rating")}</TooltipValue>
                        </>
                      )}
                    />
                  )}
                />
                <Bar
                  dataKey="count"
                  fill={NEUTRAL}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={18}
                  label={{ position: "right", fill: "var(--muted-foreground)", fontSize: 12 }}
                  animationDuration={700}
                />
              </BarChart>
            </ChartFrame>
            <SrTable
              caption="Ratings per genre"
              head={["Genre", "Ratings"]}
              rows={stats.topGenres.map((g) => [g.name, String(g.count)])}
            />
          </>
        )}
      </Panel>

      <Panel title="Films rated, last 12 months" className="lg:col-span-2">
        <ChartFrame height={180}>
          <BarChart
            data={stats.perMonth}
            margin={{ top: 8, right: 4, bottom: 0, left: -24 }}
            barCategoryGap={4}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
            <XAxis
              dataKey="month"
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              tickFormatter={(m: string) => format(parse(m, "yyyy-MM", new Date()), "MMM")}
              interval="preserveStartEnd"
            />
            <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width={48} />
            <Tooltip
              cursor={{ fill: "var(--foreground)", fillOpacity: 0.05 }}
              content={(props) => (
                <ChartTooltip
                  {...props}
                  render={(row: { month: string; count: number }) => (
                    <>
                      <TooltipTitle>
                        {format(parse(row.month, "yyyy-MM", new Date()), "MMMM yyyy")}
                      </TooltipTitle>
                      <TooltipValue>{plural(row.count, "film")}</TooltipValue>
                    </>
                  )}
                />
              )}
            />
            <Bar
              dataKey="count"
              fill={NEUTRAL}
              radius={[4, 4, 0, 0]}
              maxBarSize={40}
              animationDuration={700}
            />
          </BarChart>
        </ChartFrame>
        <SrTable
          caption="Films rated per month"
          head={["Month", "Films"]}
          rows={stats.perMonth.map((m) => [m.month, String(m.count)])}
        />
      </Panel>
    </div>
  );
}

function plural(n: number, word: string) {
  return `${n} ${n === 1 ? word : `${word}s`}`;
}

function Panel({
  title,
  aside,
  className,
  children,
}: {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`border-border bg-card/50 rounded-[var(--radius-2xl)] border p-5 md:p-6 ${className ?? ""}`}
    >
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h3 className="font-medium">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Charts are decorative to assistive tech; the table beside each carries the data. */
function ChartFrame({ height, children }: { height: number; children: ReactNode }) {
  return (
    <div aria-hidden style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {children as React.ReactElement}
      </ResponsiveContainer>
    </div>
  );
}

interface TooltipLikeProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}

function ChartTooltip<Row>({
  active,
  payload,
  render,
}: TooltipLikeProps & { render: (row: Row) => ReactNode }) {
  const row = payload?.[0]?.payload as Row | undefined;
  if (!active || !row) return null;
  return (
    <div className="border-border bg-popover text-popover-foreground rounded-xl border px-3 py-2 text-sm shadow-xl">
      {render(row)}
    </div>
  );
}

function TooltipTitle({ swatch, children }: { swatch?: string; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 font-medium">
      {swatch && (
        <span aria-hidden className="size-2.5 rounded-full" style={{ background: swatch }} />
      )}
      {children}
    </p>
  );
}

function TooltipValue({ children }: { children: ReactNode }) {
  return <p className="tabular text-muted-foreground">{children}</p>;
}

function SrTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]}>
            {row.map((cell, i) => (
              <td key={i}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
