"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

function formatNumber(n: number, decimals: number) {
  return decimals > 0 ? n.toFixed(decimals) : Math.round(n).toLocaleString();
}

/**
 * A number that counts up from zero the first time it scrolls into view.
 * Server HTML holds the final value; the animation writes to the DOM directly
 * (no re-renders), and reduced motion leaves the final value untouched.
 */
export function CountUp({
  value,
  decimals = 0,
  className,
  style,
}: {
  value: number;
  decimals?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || reduceMotion || value === 0) return;
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (n) => {
        el.textContent = formatNumber(n, decimals);
      },
    });
    return () => controls.stop();
  }, [inView, reduceMotion, value, decimals]);

  return (
    <span ref={ref} className={className} style={style}>
      {formatNumber(value, decimals)}
    </span>
  );
}
