"use client";

import type { ReactNode } from "react";
import { useReveal } from "@/lib/use-reveal";

/** Rises into view once when scrolled to; visible immediately if already on screen. */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const [ref, phase] = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} data-reveal={phase} className={className}>
      {children}
    </div>
  );
}
