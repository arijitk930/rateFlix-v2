"use client";

import type { MovieSummary, Paged } from "@rateflix/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { useDeferredValue, useEffect, useState } from "react";
import { MovieGrid, MovieGridSkeleton } from "@/components/movie/movie-grid";
import { api } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";

export function SearchView() {
  const [q, setQ] = useQueryState(
    "q",
    parseAsString.withDefault("").withOptions({ history: "replace" }),
  );
  const [input, setInput] = useState(q);
  const query = useDeferredValue(q.trim());

  useEffect(() => {
    const id = setTimeout(() => void setQ(input.trim() || null), 300);
    return () => clearTimeout(id);
  }, [input, setQ]);

  const results = useInfiniteQuery({
    queryKey: [...qk.search(query), "infinite"],
    queryFn: async ({ pageParam }) =>
      (await api.get<Paged<MovieSummary>>("/search", { params: { q: query, page: pageParam } }))
        .data,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    enabled: query.length > 0,
    staleTime: 5 * 60_000,
  });
  const total = results.data?.pages[0]?.totalResults;

  return (
    <div className="space-y-10">
      <label className="border-border bg-card/60 focus-within:border-foreground/30 flex h-16 items-center gap-4 rounded-full border px-6 transition-colors">
        <Search className="text-muted-foreground size-5" aria-hidden />
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search by title"
          autoFocus
          aria-label="Search by title"
          className="placeholder:text-muted-foreground/60 flex-1 bg-transparent text-xl outline-none"
        />
      </label>

      {query.length === 0 ? (
        <p className="text-muted-foreground">
          Start typing a title. Tip: press / anywhere to search.
        </p>
      ) : results.isPending ? (
        <MovieGridSkeleton count={12} />
      ) : results.isError ? (
        <p className="text-muted-foreground">
          Search isn&apos;t responding right now. Try again in a moment.
        </p>
      ) : total === 0 ? (
        <div>
          <p className="font-display text-3xl">No films called “{query}”.</p>
          <p className="text-muted-foreground mt-2">Check the spelling, or try fewer words.</p>
        </div>
      ) : (
        <>
          <p className="tabular text-muted-foreground text-sm" aria-live="polite">
            {total?.toLocaleString()} {total === 1 ? "result" : "results"} for “{query}”
          </p>
          <MovieGrid
            pages={results.data.pages.map((p) => p.results)}
            hasMore={Boolean(results.hasNextPage)}
            loadingMore={results.isFetchingNextPage}
            onLoadMore={() => void results.fetchNextPage()}
          />
        </>
      )}
    </div>
  );
}
