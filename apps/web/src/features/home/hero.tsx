"use client";

import { tmdbImage } from "@rateflix/shared";
import { Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ScoreBadge } from "@/components/movie/score-badge";
import { TrailerDialog } from "@/components/movie/trailer-dialog";
import { formatRuntime } from "@/lib/format";
import { useDocumentVisible } from "@/lib/use-document-visible";
import { cn } from "@/lib/utils";

/** What the hero needs about a film (kept small: it is serialized to the browser). */
export interface HeroSlide {
  id: number;
  title: string;
  overview: string;
  backdropPath: string | null;
  posterPath: string | null;
  /** null when nobody has voted yet (unreleased films), so we don't show a fake 0.0. */
  voteAverage: number | null;
  year: number | null;
  runtime: number | null;
  genres: string[];
  trailerKey: string | null;
}

const SLIDE_MS = 6_000;
/** Posters shown in the large-screen queue. */
const QUEUE_LENGTH = 5;
const FADE_S = 1.1;

const step = (i: number) => ({ "--i": i }) as CSSProperties;

/** Long titles get a smaller size so they never take over the screen. */
function titleSize(title: string) {
  const length = title.length;
  if (length <= 14) return "text-[clamp(3.5rem,11vw,9.5rem)]";
  if (length <= 24) return "text-[clamp(3.25rem,9vw,8rem)]";
  if (length <= 36) return "text-[clamp(2.75rem,7vw,6rem)]";
  return "text-[clamp(2.25rem,5.5vw,4.75rem)]";
}

/**
 * Trending films as a full-bleed carousel. The first slide arrives in the server
 * HTML; the rest load just ahead of time. Advances on its own, pauses when it is
 * hovered, focused, off screen, in a background tab or paused by the user, and
 * never auto-advances for people who prefer reduced motion.
 */
export function Hero({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [userPaused, setUserPaused] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const tabVisible = useDocumentVisible();
  const onScreen = useInView(sectionRef, { amount: 0.35 });

  const autoplay = !reduceMotion && count > 1;
  const running = autoplay && !userPaused && !trailerOpen && !focusWithin && tabVisible && onScreen;

  /** Show a slide, and make sure it and the one after it have their images mounted. */
  const goTo = useCallback(
    (index: number) => {
      const target = (index + count) % count;
      setActive(target);
      setSeen((previous) => new Set(previous).add(target).add((target + 1) % count));
    },
    [count],
  );

  /** Mount a slide's backdrop ahead of time so jumping to it never flashes empty. */
  const preload = useCallback((index: number) => {
    setSeen((previous) => (previous.has(index) ? previous : new Set(previous).add(index)));
  }, []);

  // Start loading the second backdrop shortly after the first paint, off the critical path.
  useEffect(() => {
    if (count < 2) return;
    const id = setTimeout(() => setSeen((previous) => new Set(previous).add(1)), 1_500);
    return () => clearTimeout(id);
  }, [count]);

  const slide = slides[active] ?? slides[0];
  if (!slide) return null;

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight") goTo(active + 1);
    else if (event.key === "ArrowLeft") goTo(active - 1);
  }

  // Touch swipe (mouse and keyboard have their own controls).
  function onPointerDown(event: PointerEvent) {
    swipeStart.current =
      event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
  }
  function onPointerUp(event: PointerEvent) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(active + (dx < 0 ? 1 : -1));
  }

  const genres = slide.genres.slice(0, 2).join(" / ");
  const meta = [slide.year, formatRuntime(slide.runtime), genres].filter(Boolean);

  return (
    // Always "dark": the screen in a screening room is dark whatever the house lights are.
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Trending films"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipeStart.current = null)}
      // Keyboard focus pauses (someone is navigating); a mouse click leaving focus on a button must not.
      onFocusCapture={(event) => {
        if ((event.target as HTMLElement).matches(":focus-visible")) setFocusWithin(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocusWithin(false);
        }
      }}
      className="hero-screen bg-background text-foreground dark relative isolate flex min-h-[calc(100svh-6.5rem)] touch-pan-y items-end overflow-hidden"
    >
      {slides.map(
        (item, i) =>
          seen.has(i) && (
            <Backdrop
              key={item.id}
              slide={item}
              active={i === active}
              priority={i === 0}
              animated={!reduceMotion}
            />
          ),
      )}

      {/* Scrims: fade into the page at the bottom, keep text legible on the left. */}
      <div
        aria-hidden
        className="absolute inset-0 z-[2]"
        style={{
          background:
            "linear-gradient(to top, rgb(var(--hero-scrim)) 4%, rgb(var(--hero-scrim) / 0.75) 32%, transparent 70%), linear-gradient(to right, rgb(var(--hero-scrim) / 0.85), transparent 65%)",
        }}
      />

      {autoplay && (
        <button
          type="button"
          onClick={() => setUserPaused((paused) => !paused)}
          aria-label={userPaused ? "Resume slideshow" : "Pause slideshow"}
          className="absolute right-4 top-4 z-20 flex size-10 items-center justify-center rounded-full bg-black/35 text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-black/55"
        >
          {userPaused ? (
            <Play className="size-4 fill-current" />
          ) : (
            <Pause className="size-4 fill-current" />
          )}
        </button>
      )}

      {/* The screen is inset 12px (16px md), so pad 12px/16px less to keep the text on the page grid. */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1368px] gap-10 px-2 pb-10 pt-20 md:px-6 md:pb-14 lg:grid-cols-[1fr_auto] lg:items-end">
        <div
          role="group"
          aria-roledescription="slide"
          aria-label={`${active + 1} of ${count}`}
          aria-live={running ? "off" : "polite"}
          className="max-w-3xl"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.id}
              exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
              transition={{ duration: 0.25, ease: "easeIn" }}
            >
              <p className="animate-rise text-foreground/70 mb-4 text-sm" style={step(0)}>
                Trending today
              </p>
              <h1
                className={cn("animate-rise font-display text-balance", titleSize(slide.title))}
                style={step(1)}
              >
                {slide.title}
              </h1>
              <div
                className="animate-rise text-foreground/80 mt-6 flex flex-wrap items-center gap-x-5 gap-y-2"
                style={step(2)}
              >
                {slide.voteAverage !== null && (
                  <ScoreBadge
                    score={slide.voteAverage}
                    variant="dot"
                    label="TMDB score"
                    className="text-base"
                  />
                )}
                {meta.map((item) => (
                  <span key={String(item)} className="tabular">
                    {item}
                  </span>
                ))}
              </div>
              {slide.overview && (
                <p
                  className="animate-rise text-foreground/75 mt-5 line-clamp-3 max-w-xl text-lg leading-relaxed"
                  style={step(3)}
                >
                  {slide.overview}
                </p>
              )}
              <div className="animate-rise mt-8 flex flex-wrap gap-3" style={step(4)}>
                <Link
                  href={`/movie/${slide.id}`}
                  className="bg-foreground text-background inline-flex h-11 items-center rounded-full px-6 font-semibold transition-transform hover:scale-[1.03] active:scale-[0.98]"
                >
                  Rate this film
                </Link>
                {slide.trailerKey && (
                  <TrailerDialog
                    youtubeKey={slide.trailerKey}
                    title={slide.title}
                    onOpenChange={setTrailerOpen}
                  />
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 && (
          <Indicators
            slides={slides}
            active={active}
            autoplay={autoplay}
            running={running}
            onSelect={goTo}
            onPreload={preload}
            onNext={() => goTo(active + 1)}
          />
        )}
      </div>
    </section>
  );
}

/**
 * One layer per film. The active layer fades in over the previous one (which
 * only fades out afterwards, so there is never a gap) while drifting slowly.
 */
function Backdrop({
  slide,
  active,
  priority,
  animated,
}: {
  slide: HeroSlide;
  active: boolean;
  priority: boolean;
  animated: boolean;
}) {
  const src = tmdbImage(slide.backdropPath, "original");
  if (!src) return null;
  return (
    <motion.div
      aria-hidden
      className="absolute inset-0"
      style={{ zIndex: active ? 1 : 0 }}
      initial={false}
      animate={{ opacity: active ? 1 : 0 }}
      transition={
        !animated
          ? { duration: 0 }
          : active
            ? { duration: FADE_S, ease: "easeInOut" }
            : { duration: 0.01, delay: FADE_S }
      }
    >
      <motion.div
        className="absolute inset-0 origin-[62%_38%]"
        initial={{ scale: animated ? 1.05 : 1 }}
        animate={{ scale: animated ? (active ? 1.14 : 1.05) : 1 }}
        transition={
          active
            ? { duration: SLIDE_MS / 1000 + 2, ease: "linear" }
            : { duration: 0, delay: FADE_S + 0.1 }
        }
      >
        <Image
          src={src}
          alt=""
          fill
          priority={priority}
          sizes="100vw"
          className="object-cover object-[center_25%]"
        />
      </motion.div>
    </motion.div>
  );
}

/**
 * Navigation for the carousel.
 *
 * Large screens: a rolling queue of posters. The playing film is always first and
 * each time it advances the strip glides left, so the next films are always lined
 * up after it and the one that just played rejoins the end. There is no jump back
 * to the start. Small screens: one thin bar per film (story style).
 *
 * The active item's bar fills over the slide duration and, when it ends, asks for
 * the next slide.
 */
function Indicators({
  slides,
  active,
  autoplay,
  running,
  onSelect,
  onPreload,
  onNext,
}: {
  slides: HeroSlide[];
  active: number;
  autoplay: boolean;
  running: boolean;
  onSelect: (index: number) => void;
  onPreload: (index: number) => void;
  onNext: () => void;
}) {
  const count = slides.length;
  const queue = Array.from({ length: Math.min(QUEUE_LENGTH, count) }, (_, offset) => ({
    slide: slides[(active + offset) % count]!,
    index: (active + offset) % count,
  }));

  function progress(slide: HeroSlide) {
    if (!autoplay) return <span className="block h-full w-full rounded-full bg-white" />;
    return (
      <span
        key={slide.id}
        className="hero-progress block h-full w-full rounded-full bg-white"
        style={
          {
            "--hero-slide-ms": `${SLIDE_MS}ms`,
            animationPlayState: running ? "running" : "paused",
          } as CSSProperties
        }
        onAnimationEnd={(event: AnimationEvent) => {
          if (event.target === event.currentTarget) onNext();
        }}
      />
    );
  }

  return (
    <nav aria-label="Choose a film" className="lg:justify-self-end">
      {/* Large screens: rolling poster queue. */}
      <ul className="relative hidden gap-3 lg:flex">
        <AnimatePresence initial={false} mode="popLayout">
          {queue.map(({ slide, index }, position) => {
            const isActive = position === 0;
            const poster = tmdbImage(slide.posterPath, "w185");
            return (
              <motion.li
                key={slide.id}
                layout
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ type: "spring", stiffness: 340, damping: 34 }}
              >
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  onPointerEnter={() => onPreload(index)}
                  onFocus={() => onPreload(index)}
                  aria-label={`Show ${slide.title}`}
                  aria-current={isActive ? "true" : undefined}
                  className="group block w-24 text-left"
                >
                  <span
                    className={cn(
                      "relative block aspect-[2/3] overflow-hidden rounded-[var(--radius-poster)] ring-1 transition-[opacity,box-shadow] duration-500",
                      isActive
                        ? "ring-white/70"
                        : "opacity-55 ring-white/10 group-hover:opacity-100 group-hover:ring-white/40",
                    )}
                  >
                    {poster && (
                      <Image
                        src={poster}
                        alt=""
                        fill
                        sizes="96px"
                        className="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-105"
                      />
                    )}
                  </span>
                  <span className="mt-2.5 block h-1 overflow-hidden rounded-full bg-white/20">
                    {isActive && progress(slide)}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {/* Small screens: one bar per film. */}
      <ul className="flex gap-1.5 lg:hidden">
        {slides.map((slide, index) => {
          const isActive = index === active;
          return (
            <li key={slide.id} className="flex-1">
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-label={`Show ${slide.title}`}
                aria-current={isActive ? "true" : undefined}
                className="block w-full py-2.5"
              >
                <span className="block h-1 overflow-hidden rounded-full bg-white/20">
                  {isActive && progress(slide)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
