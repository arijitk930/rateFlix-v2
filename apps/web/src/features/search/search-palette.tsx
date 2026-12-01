"use client";

import type { MovieSummary, Paged } from "@rateflix/shared";
import { tmdbImage } from "@rateflix/shared";
import { useQuery } from "@tanstack/react-query";
import { Film, Search } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState } from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { ScoreBadge } from "@/components/movie/score-badge";
import { api } from "@/lib/api/client";
import { qk } from "@/lib/query-keys";

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/** ⌘K / Ctrl+K / "/" movie search. Enter on "Search all" opens the full results page. */
export function SearchPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const q = useDeferredValue(useDebounced(input.trim(), 220));

  const { data, isFetching } = useQuery({
    queryKey: qk.search(q),
    queryFn: async () => (await api.get<Paged<MovieSummary>>("/search", { params: { q } })).data,
    enabled: q.length >= 2,
    staleTime: 5 * 60_000,
    placeholderData: (previous) => previous,
  });

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing =
        target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (
        (event.key === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" && !typing)
      ) {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  function go(href: string) {
    onOpenChange(false);
    setInput("");
    router.push(href);
  }

  const results = q.length >= 2 ? (data?.results.slice(0, 8) ?? []) : [];

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search movies"
      description="Search by title"
      className="rounded-3xl! bg-popover/95 top-[18%] max-w-xl translate-y-0 overflow-hidden border-white/10 p-0 shadow-[0_40px_120px_-20px_rgb(0_0_0/0.7)] backdrop-blur-xl"
    >
      <Command shouldFilter={false} className="bg-transparent">
        <CommandInput
          value={input}
          onValueChange={setInput}
          placeholder="Search for a movie…"
          className="h-14 text-base"
        />
        <CommandList className="max-h-[min(60vh,460px)]">
          {q.length >= 2 && !isFetching && results.length === 0 && (
            <CommandEmpty>No movies match “{q}”. Try a shorter title.</CommandEmpty>
          )}
          {q.length < 2 && (
            <p className="text-muted-foreground px-4 py-8 text-center text-sm">
              Type at least two letters. Press{" "}
              <kbd className="bg-muted rounded px-1.5 py-0.5 text-xs">Esc</kbd> to close.
            </p>
          )}
          {results.length > 0 && (
            <CommandGroup heading="Movies">
              {results.map((movie) => {
                const thumb = tmdbImage(movie.posterPath, "w92");
                return (
                  <CommandItem
                    key={movie.id}
                    value={String(movie.id)}
                    onSelect={() => go(`/movie/${movie.id}`)}
                    className="gap-3 rounded-xl py-2"
                  >
                    <span className="bg-muted relative h-14 w-10 shrink-0 overflow-hidden rounded-[4px]">
                      {thumb ? (
                        <Image src={thumb} alt="" fill sizes="40px" className="object-cover" />
                      ) : (
                        <Film className="text-muted-foreground m-auto mt-4 size-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{movie.title}</span>
                      <span className="tabular text-muted-foreground text-xs">
                        {movie.year ?? "Unreleased"}
                      </span>
                    </span>
                    {movie.voteCount > 0 && (
                      <ScoreBadge score={movie.voteAverage} variant="dot" label="TMDB score" />
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}
          {q.length >= 2 && (
            <CommandGroup>
              <CommandItem
                value="__all"
                onSelect={() => go(`/search?q=${encodeURIComponent(q)}`)}
                className="rounded-xl"
              >
                <Search className="size-4" />
                Search all results for “{q}”
              </CommandItem>
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
