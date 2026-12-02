"use client";

import type { MovieSummary, Paged } from "@rateflix/shared";
import { tmdbImage } from "@rateflix/shared";
import { useQuery } from "@tanstack/react-query";
import { Command } from "cmdk";
import {
  ArrowRight,
  Bookmark,
  Compass,
  CornerDownLeft,
  Film,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ScoreBadge } from "@/components/movie/score-badge";
import { useMe } from "@/features/auth/use-auth";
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

const ITEM =
  "group flex cursor-pointer items-center gap-3.5 rounded-2xl px-3 py-2.5 text-sm outline-none transition-colors data-[selected=true]:bg-foreground/[0.07]";
const GROUP =
  "px-2 pb-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground";

/**
 * ⌘K / Ctrl+K / "/" search. Empty: trending films and quick jumps. Typing:
 * live title results; Enter on "See all results" opens the full page.
 */
export function SearchPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { data: me } = useMe();
  const [input, setInput] = useState("");
  const q = useDeferredValue(useDebounced(input.trim(), 200));
  const searching = q.length >= 2;

  const results = useQuery({
    queryKey: qk.search(q),
    queryFn: async () => (await api.get<Paged<MovieSummary>>("/search", { params: { q } })).data,
    enabled: searching,
    staleTime: 5 * 60_000,
    placeholderData: (previous) => previous,
  });

  const trending = useQuery({
    queryKey: ["palette", "trending"],
    queryFn: async () => (await api.get<Paged<MovieSummary>>("/movies/lists/trending")).data,
    enabled: open,
    staleTime: 30 * 60_000,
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

  const movies = searching ? (results.data?.results.slice(0, 7) ?? []) : [];
  const pending = searching && (results.isFetching || input.trim() !== q);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setInput("");
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="bg-popover/90 top-[12vh] max-w-[calc(100%-1.5rem)] translate-y-0 gap-0 overflow-hidden rounded-[28px] p-0 backdrop-blur-2xl sm:max-w-2xl"
      >
        <DialogTitle className="sr-only">Search movies</DialogTitle>
        <DialogDescription className="sr-only">
          Search by title, or pick a trending film
        </DialogDescription>

        <Command shouldFilter={false} loop className="flex flex-col">
          <div className="border-border relative flex h-16 items-center gap-3 border-b px-5">
            <Search className="text-muted-foreground size-5 shrink-0" aria-hidden />
            <Command.Input
              value={input}
              onValueChange={setInput}
              placeholder="Search for a movie"
              className="placeholder:text-muted-foreground/70 h-full flex-1 bg-transparent text-lg outline-none"
            />
            <Kbd>Esc</Kbd>
            <AnimatePresence>
              {pending && (
                <motion.span
                  aria-hidden
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-x-0 bottom-0 h-px overflow-hidden"
                >
                  <span className="via-foreground/60 block h-full w-1/3 animate-[palette-scan_1s_ease-in-out_infinite] bg-gradient-to-r from-transparent to-transparent" />
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <Command.List className="max-h-[min(58vh,480px)] overflow-y-auto overscroll-contain pt-1 [scrollbar-width:thin]">
            {searching ? (
              <>
                {!pending && movies.length === 0 && (
                  <Command.Empty className="px-6 py-12 text-center">
                    <p className="font-medium">No films match “{q}”</p>
                    <p className="text-muted-foreground mt-1 text-sm">
                      Try fewer words or check the spelling.
                    </p>
                  </Command.Empty>
                )}
                {movies.length > 0 && (
                  <Command.Group heading="Films" className={GROUP}>
                    {movies.map((movie) => (
                      <MovieItem
                        key={movie.id}
                        movie={movie}
                        onSelect={() => go(`/movie/${movie.id}`)}
                      />
                    ))}
                  </Command.Group>
                )}
                <Command.Group className={GROUP}>
                  <Command.Item
                    value="__all"
                    onSelect={() => go(`/search?q=${encodeURIComponent(q)}`)}
                    className={ITEM}
                  >
                    <IconTile>
                      <Search className="size-4" />
                    </IconTile>
                    <span className="flex-1">
                      See all results for <span className="font-medium">“{q}”</span>
                    </span>
                    <ArrowRight className="text-muted-foreground size-4 opacity-0 transition-opacity group-data-[selected=true]:opacity-100" />
                  </Command.Item>
                  <Command.Item
                    value="__ask"
                    onSelect={() => go(`/ask?q=${encodeURIComponent(q)}`)}
                    className={ITEM}
                  >
                    <IconTile>
                      <Sparkles className="size-4" />
                    </IconTile>
                    <span className="flex-1">
                      Ask for films like <span className="font-medium">“{q}”</span>
                    </span>
                    <ArrowRight className="text-muted-foreground size-4 opacity-0 transition-opacity group-data-[selected=true]:opacity-100" />
                  </Command.Item>
                </Command.Group>
              </>
            ) : (
              <>
                {trending.data && (
                  <Command.Group heading="Trending today" className={GROUP}>
                    {trending.data.results
                      .filter((m) => m.posterPath)
                      .slice(0, 5)
                      .map((movie) => (
                        <MovieItem
                          key={movie.id}
                          movie={movie}
                          onSelect={() => go(`/movie/${movie.id}`)}
                        />
                      ))}
                  </Command.Group>
                )}
                <Command.Group heading="Jump to" className={GROUP}>
                  <JumpItem
                    icon={<Compass className="size-4" />}
                    label="Browse every film"
                    onSelect={() => go("/browse")}
                  />
                  <JumpItem
                    icon={<Trophy className="size-4" />}
                    label="Highest rated of all time"
                    onSelect={() => go("/browse?sort=rating")}
                  />
                  {me && (
                    <JumpItem
                      icon={<Bookmark className="size-4" />}
                      label="Your watchlist"
                      onSelect={() => go("/watchlist")}
                    />
                  )}
                </Command.Group>
              </>
            )}
          </Command.List>

          <footer className="border-border text-muted-foreground flex items-center gap-5 border-t px-5 py-3 text-xs">
            <span className="flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> to move
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CornerDownLeft className="size-3" />
              </Kbd>
              to open
            </span>
            <span className="ml-auto hidden sm:inline">Movie data from TMDB</span>
          </footer>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function MovieItem({ movie, onSelect }: { movie: MovieSummary; onSelect: () => void }) {
  const thumb = tmdbImage(movie.posterPath, "w92");
  return (
    <Command.Item value={`movie-${movie.id}`} onSelect={onSelect} className={ITEM}>
      <span className="bg-muted ring-foreground/10 relative h-[60px] w-10 shrink-0 overflow-hidden rounded-[5px] ring-1">
        {thumb ? (
          <Image src={thumb} alt="" fill sizes="40px" className="object-cover" />
        ) : (
          <Film className="text-muted-foreground absolute inset-0 m-auto size-4" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{movie.title}</span>
        <span className="tabular text-muted-foreground text-xs">{movie.year ?? "Coming soon"}</span>
      </span>
      {movie.voteCount > 0 && (
        <ScoreBadge score={movie.voteAverage} variant="dot" label="TMDB score" />
      )}
    </Command.Item>
  );
}

function JumpItem({
  icon,
  label,
  onSelect,
}: {
  icon: ReactNode;
  label: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item value={label} onSelect={onSelect} className={ITEM}>
      <IconTile>{icon}</IconTile>
      <span className="flex-1">{label}</span>
      <ArrowRight className="text-muted-foreground size-4 opacity-0 transition-opacity group-data-[selected=true]:opacity-100" />
    </Command.Item>
  );
}

function IconTile({ children }: { children: ReactNode }) {
  return (
    <span className="bg-foreground/[0.06] text-muted-foreground group-data-[selected=true]:text-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
      {children}
    </span>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="border-border bg-background/60 text-muted-foreground inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 font-sans text-[11px]">
      {children}
    </kbd>
  );
}
