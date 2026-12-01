"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

/**
 * A titled, horizontally scrolling row. It moves with every input people
 * reach for: arrow buttons in the header (always visible on desktop), mouse
 * drag, trackpad swipes, Shift + wheel, touch and the keyboard.
 */
export function ShelfScroller({
  label,
  header,
  action,
  children,
}: {
  label: string;
  header: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startLeft: 0 });
  const [edges, setEdges] = useState({ start: true, end: false });
  const [dragging, setDragging] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 8,
      end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);

  const page = (direction: 1 | -1) =>
    ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.8, behavior: "smooth" });

  // ── Mouse drag (touch and pens already scroll natively) ──
  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0 || !ref.current) return;
    drag.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startLeft: ref.current.scrollLeft,
    };
  }
  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state.active || !ref.current) return;
    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) > 6) {
      state.moved = true;
      setDragging(true);
    }
    if (state.moved) ref.current.scrollLeft = state.startLeft - dx;
  }
  function endDrag() {
    if (!drag.current.active) return;
    drag.current.active = false;
    setDragging(false);
  }
  // A drag shouldn't count as a click on the poster it ended over.
  function onClickCapture(event: ReactMouseEvent) {
    if (drag.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.moved = false;
    }
  }

  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-6">
        <div className="min-w-0">{header}</div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          <div className="hidden gap-1.5 md:flex" role="group" aria-label={`Scroll ${label}`}>
            {(["start", "end"] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => page(side === "start" ? -1 : 1)}
                disabled={edges[side]}
                aria-label={side === "start" ? "Previous" : "Next"}
                className="border-border text-foreground hover:bg-foreground hover:text-background flex size-10 items-center justify-center rounded-full border transition-all duration-300 disabled:pointer-events-none disabled:opacity-30"
              >
                {side === "start" ? (
                  <ChevronLeft className="size-5" />
                ) : (
                  <ChevronRight className="size-5" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        ref={ref}
        onScroll={update}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
        role="region"
        aria-label={label}
        tabIndex={0}
        className={cn(
          "no-scrollbar -ml-5 mr-[calc(50%-50vw)] flex gap-4 overflow-x-auto px-5 pb-4 md:-ml-10 md:gap-5 md:px-10",
          // Snap only when not dragging, so the drag follows the cursor 1:1 and settles on release.
          dragging
            ? "cursor-grabbing select-none"
            : "snap-x snap-mandatory scroll-px-5 md:cursor-grab md:scroll-px-10",
        )}
      >
        {children}
      </div>
    </div>
  );
}
