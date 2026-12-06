"use client";

import { useSyncExternalStore } from "react";

// True once the window has scrolled more than `px`. useSyncExternalStore (not effect + state): React reads the
// value during render and re-renders only when the boolean flips, not on every scroll event.

const subscribe = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};

export function useScrolledPast(px: number): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > px,
    () => false,
  );
}
