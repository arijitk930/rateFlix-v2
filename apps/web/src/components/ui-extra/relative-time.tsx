"use client";

import { format, formatDistanceToNowStrict } from "date-fns";
import { useHydrated } from "@/lib/use-hydrated";

/**
 * "3 days ago", computed in the browser. Server/prerendered HTML shows a fixed
 * date instead, so cached pages never freeze a stale "just now".
 */
export function RelativeTime({ date, suffix }: { date: string; suffix?: string }) {
  const hydrated = useHydrated();
  const value = new Date(date);
  return (
    <time dateTime={date} title={format(value, "PPpp")} suppressHydrationWarning>
      {hydrated
        ? formatDistanceToNowStrict(value, { addSuffix: true })
        : format(value, "MMM d, yyyy")}
      {suffix}
    </time>
  );
}
