"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

const MAX_TILT_Y = 11; // degrees, left/right
const MAX_TILT_X = 9; // degrees, up/down

/**
 * Wraps a poster and makes it lean toward the cursor, with a glare that follows
 * the pointer. It only writes CSS variables (see .poster-tilt in globals.css), so
 * moving the mouse never re-renders React. Mouse only: touch has no hover, and
 * reduced-motion users keep just the lift and shadow.
 */
export function PosterTilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function setVars(el: HTMLElement, vars: Record<string, string>) {
    for (const [name, value] of Object.entries(vars)) el.style.setProperty(name, value);
  }

  function neutral(el: HTMLElement) {
    cancelAnimationFrame(frame.current);
    setVars(el, { "--rx": "0deg", "--ry": "0deg" });
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      setVars(el, {
        "--ry": `${((x - 0.5) * 2 * MAX_TILT_Y).toFixed(2)}deg`,
        "--rx": `${((0.5 - y) * 2 * MAX_TILT_X).toFixed(2)}deg`,
        "--mx": `${(x * 100).toFixed(1)}%`,
        "--my": `${(y * 100).toFixed(1)}%`,
      });
    });
  }

  return (
    <div
      ref={ref}
      className="poster-tilt"
      onPointerMove={onPointerMove}
      onPointerLeave={() => ref.current && neutral(ref.current)}
      // Press = flat again, so the poster-to-page morph starts from an untilted poster.
      onPointerDown={() => ref.current && neutral(ref.current)}
    >
      {children}
      <span aria-hidden className="poster-glare" />
    </div>
  );
}
