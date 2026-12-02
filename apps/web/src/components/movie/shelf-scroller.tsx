"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { useReveal } from "@/lib/use-reveal";
import { cn } from "@/lib/utils";

/** Fade whichever side still has films beyond it, as a hint that the row scrolls. */
function fadeMask({ start, end }: { start: boolean; end: boolean }) {
  if (start && end) return undefined;
  const left = start ? "black 0" : "transparent 0, black 48px";
  const right = end ? "black 100%" : "black calc(100% - 48px), transparent 100%";
  return `linear-gradient(to right, ${left}, ${right})`;
}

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
  const [revealRef, phase] = useReveal<HTMLDivElement>();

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

  // Each poster learns its position, so the entrance can stagger left to right.
  const items = Children.map(children, (child, n) =>
    isValidElement<{ style?: CSSProperties }>(child)
      ? cloneElement(child as ReactElement<{ style?: CSSProperties }>, {
          style: { ...child.props.style, "--n": n } as CSSProperties,
        })
      : child,
  );

  return (
    <div ref={revealRef} data-shelf={phase}>
      <div className="shelf-head mb-5 flex items-end justify-between gap-6">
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
        data-dragging={dragging}
        style={{ maskImage: fadeMask(edges), WebkitMaskImage: fadeMask(edges) }}
        className={cn(
          // The same width as the header (first poster under the title, last under the arrows).
          // The padding, offset by negative margins, gives the hover lift, tilt and shadow
          // room, which the row's overflow would otherwise clip.
          "shelf-row spotlight-group no-scrollbar -mx-2 -mb-2 -mt-5 flex gap-4 overflow-x-auto px-2 pb-7 pt-5 md:gap-5",
          // Snap only when not dragging, so the drag follows the cursor 1:1 and settles on release.
          dragging
            ? "cursor-grabbing select-none"
            : "snap-x snap-mandatory scroll-px-2 md:cursor-grab",
        )}
      >
        {items}
      </div>
    </div>
  );
}
