"use client";

import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { formatCount } from "@/lib/format";

// Number that counts up once when it scrolls into view (Indian grouping). Writes to the DOM node directly, so
// there is no re-render per frame. Screen readers get the final value (aria-label); reduced motion skips the count.

export default function CountUp({ value, duration = 1.1 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView) return;
    if (reduce) {
      node.textContent = formatCount(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => (node.textContent = formatCount(Math.round(v))),
    });
    return () => controls.stop();
  }, [inView, reduce, value, duration]);

  return (
    <span ref={ref} aria-label={formatCount(value)}>
      {formatCount(inView ? 0 : value)}
    </span>
  );
}
