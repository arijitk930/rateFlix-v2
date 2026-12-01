"use client";

import { DISCOVER_SORTS, type Genre, type MovieSummary, type Paged } from "@rateflix/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { LayoutGroup, motion } from "motion/react";
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useEffect, useState } from "react";
import { MovieGrid, MovieGridSkeleton } from "@/components/movie/movie-grid";
import { Segmented } from "@/components/ui-extra/segmented";
import { api } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const filtersParsers = {
  genre: parseAsInteger,
  year: parseAsInteger,
  sort: parseAsStringLiteral(DISCOVER_SORTS).withDefault("popularity"),
};

const SORT_LABELS = { popularity: "Popular", rating: "Highest rated", latest: "Newest" } as const;
const THIS_YEAR = new Date().getFullYear();

export function BrowseView({ genres }: { genres: Genre[] }) {
  // Filters live in the URL, so a filtered view can be shared or bookmarked.
  const [filters, setFilters] = useQueryStates(filtersParsers, {
    history: "replace",
    scroll: false,
  });
  const [yearInput, setYearInput] = useState(filters.year ? String(filters.year) : "");

  // Only commit a year once it's four digits and plausible (no fetch per keystroke).
  useEffect(() => {
    const id = setTimeout(() => {
      const year = Number(yearInput);
      if (yearInput === "") void setFilters({ year: null });
      else if (/^\d{4}$/.test(yearInput) && year >= 1900 && year <= THIS_YEAR + 5)
        void setFilters({ year });
    }, 400);
    return () => clearTimeout(id);
  }, [yearInput, setFilters]);

  const query = useInfiniteQuery({
    queryKey: qk.discover(filters),
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Paged<MovieSummary>>("/discover", {
          params: {
            ...filters,
            genre: filters.genre ?? undefined,
            year: filters.year ?? undefined,
            page: pageParam,
          },
        })
      ).data,
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    staleTime: 5 * 60_000,
  });

  const selectedGenre = genres.find((g) => g.id === filters.genre);
  const total = query.data?.pages[0]?.totalResults;

  return (
    <div className="space-y-10">
      <div className="space-y-6">
        <LayoutGroup id="genres">
          <div
            className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0"
            role="group"
            aria-label="Genre"
          >
            <GenreChip active={!filters.genre} onClick={() => setFilters({ genre: null })}>
              All genres
            </GenreChip>
            {genres.map((genre) => (
              <GenreChip
                key={genre.id}
                active={filters.genre === genre.id}
                onClick={() => setFilters({ genre: genre.id })}
              >
                {genre.name}
              </GenreChip>
            ))}
          </div>
        </LayoutGroup>

        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Sort by"
            value={filters.sort}
            onChange={(sort) => setFilters({ sort })}
            options={DISCOVER_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }))}
          />
          <label className="border-border bg-card/60 flex h-10 items-center gap-2 rounded-full border pl-4 pr-2 text-sm">
            <span className="text-muted-foreground">Year</span>
            <input
              inputMode="numeric"
              maxLength={4}
              value={yearInput}
              onChange={(e) => setYearInput(e.target.value.replace(/\D/g, ""))}
              placeholder="Any"
              className="tabular placeholder:text-muted-foreground/60 w-14 bg-transparent outline-none"
              aria-label="Release year"
            />
            {yearInput && (
              <button
                type="button"
                onClick={() => setYearInput("")}
                className="text-muted-foreground hover:text-foreground rounded-full px-2"
              >
                Clear
              </button>
            )}
          </label>
          {total !== undefined && (
            <p className="tabular text-muted-foreground ml-auto text-sm" aria-live="polite">
              {total.toLocaleString()} {total === 1 ? "film" : "films"}
              {selectedGenre ? ` in ${selectedGenre.name}` : ""}
              {filters.year ? ` from ${filters.year}` : ""}
            </p>
          )}
        </div>
      </div>

      {query.isPending ? (
        <MovieGridSkeleton />
      ) : query.isError ? (
        <p className="border-border text-muted-foreground rounded-[var(--radius-2xl)] border p-8">
          Couldn&apos;t load films right now.{" "}
          <button
            type="button"
            onClick={() => query.refetch()}
            className="text-foreground underline underline-offset-4"
          >
            Try again
          </button>
        </p>
      ) : query.data.pages[0]?.results.length === 0 ? (
        <div className="border-border rounded-[var(--radius-2xl)] border border-dashed p-10">
          <p className="font-display text-3xl">Nothing matches those filters.</p>
          <p className="text-muted-foreground mt-2">Try another year or remove the genre.</p>
        </div>
      ) : (
        <MovieGrid
          pages={query.data.pages.map((p) => p.results)}
          hasMore={Boolean(query.hasNextPage)}
          loadingMore={query.isFetchingNextPage}
          onLoadMore={() => void query.fetchNextPage()}
        />
      )}
    </div>
  );
}

function GenreChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative shrink-0 rounded-full border px-4 py-2 text-sm transition-colors",
        active
          ? "text-background border-transparent"
          : "border-border text-muted-foreground hover:text-foreground",
      )}
    >
      {active && (
        <motion.span
          layoutId="genre-pill"
          className="bg-foreground absolute inset-0 rounded-full"
          transition={{ type: "spring", stiffness: 480, damping: 38 }}
        />
      )}
      <span className="relative">{children}</span>
    </button>
  );
}
