// Small, dependency-free helpers shared by the SVG charts.

/** Clean axis ticks from 0 up to a round number ≥ max (e.g. max 37 → 0, 10, 20, 30, 40). */
export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((m) => m >= raw) ?? raw;
  // Whole numbers only: counts and rupees never have fractions.
  const whole = Math.max(1, Math.ceil(step));
  const top = Math.ceil(max / whole) * whole;
  return Array.from({ length: top / whole + 1 }, (_, i) => i * whole);
}

/** Indian compact figures for axes: 950 · 1.2K · 3.4L · 1.1Cr. */
export function compactIndian(n: number): string {
  const abs = Math.abs(n);
  const trim = (v: number) => (v >= 10 ? Math.round(v).toString() : v.toFixed(1).replace(/\.0$/, ""));
  if (abs >= 1e7) return `${trim(n / 1e7)}Cr`;
  if (abs >= 1e5) return `${trim(n / 1e5)}L`;
  if (abs >= 1e3) return `${trim(n / 1e3)}K`;
  return String(n);
}

/** Indexes of ~`count` evenly spaced x labels, always including the first and last. */
export function labelIndexes(length: number, count = 5): number[] {
  if (length <= count) return Array.from({ length }, (_, i) => i);
  const step = (length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => Math.round(i * step));
}

export const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
