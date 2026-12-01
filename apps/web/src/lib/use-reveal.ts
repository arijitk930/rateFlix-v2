"use client";

import { useEffect, useRef, useState } from "react";

export type RevealPhase = "idle" | "armed" | "shown";

/**
 * Scroll-reveal that never hides server-rendered content up front:
 * - "idle": visible as rendered (initial state, and for anything already on screen)
 * - "armed": was below the fold at load, hidden until it scrolls into view
 * - "shown": scrolled into view, plays its entrance once
 * Reduced motion keeps everything "idle".
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [phase, setPhase] = useState<RevealPhase>("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (first) {
          first = false;
          // Already visible on load: leave it alone (no flash, no delay).
          if (entry.isIntersecting) return observer.disconnect();
          setPhase("armed");
          return;
        }
        if (entry.isIntersecting) {
          setPhase("shown");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, phase] as const;
}
