"use client";

import { useEffect, type RefObject } from "react";
import { useMotionValue, useMotionValueEvent, useScroll, type MotionValue } from "motion/react";

/**
 * 0 → 1 progress of an element through the screen, for scroll-linked effects.
 * Motion's `useScroll({ target })` measures the element with offsetTop (un-zoomed px) but the page scrolls in
 * zoomed px, so with the display zoom (lib/displayZoom) it lagged behind. getBoundingClientRect and innerHeight
 * are both in the same screen px, so this stays right at any zoom.
 *
 * `measure(rect, screenHeight)` turns the element's box into progress (clamped to 0–1).
 */
export function useViewportProgress(
  ref: RefObject<HTMLElement | null>,
  measure: (rect: DOMRect, screenHeight: number) => number,
): MotionValue<number> {
  const progress = useMotionValue(0);
  const { scrollY } = useScroll();

  const update = () => {
    const el = ref.current;
    if (!el) return;
    const value = measure(el.getBoundingClientRect(), window.innerHeight);
    progress.set(Math.min(1, Math.max(0, value)));
  };

  useMotionValueEvent(scrollY, "change", update);
  // First paint and window resizes (no scroll event then). Only a motion value changes: no React state.
  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  });

  return progress;
}
