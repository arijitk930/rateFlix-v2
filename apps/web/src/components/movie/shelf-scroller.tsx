"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Horizontal, snap-scrolling row with arrow buttons that appear only when there's more. */
export function ShelfScroller({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);

  const page = (direction: 1 | -1) =>
    ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.85, behavior: "smooth" });

  return (
    <div className="group/shelf relative">
      <div
        ref={ref}
        onScroll={update}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="no-scrollbar -ml-5 mr-[calc(50%-50vw)] flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 md:-ml-10 md:scroll-px-10 md:gap-5 md:px-10"
      >
        {children}
      </div>
      {(["start", "end"] as const).map((side) => (
        <button
          key={side}
          type="button"
          onClick={() => page(side === "start" ? -1 : 1)}
          aria-label={side === "start" ? "Scroll back" : "Scroll forward"}
          className={cn(
            "bg-background/80 text-foreground absolute top-[38%] z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 shadow-xl backdrop-blur-md transition-all duration-300 hover:scale-105 md:flex",
            side === "start" ? "-left-2" : "-right-2",
            edges[side]
              ? "pointer-events-none opacity-0"
              : "opacity-0 focus-visible:opacity-100 group-hover/shelf:opacity-100",
          )}
        >
          {side === "start" ? (
            <ChevronLeft className="size-5" />
          ) : (
            <ChevronRight className="size-5" />
          )}
        </button>
      ))}
    </div>
  );
}
