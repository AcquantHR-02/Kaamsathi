import { formatDate, formatShortDate } from "@/lib/format";
import type { TrendPoint } from "../types/admin.types";

// Trend points carry plain IST days ("2026-11-29"). Noon IST keeps every formatter on the same calendar day.
const atNoonIst = (day: string) => `${day}T06:30:00Z`;

export const dayLabel = (day: string) => formatDate(atNoonIst(day));
export const dayTick = (day: string) => formatShortDate(atNoonIst(day));

/** People who signed up that day (admins are never in trends). */
export const signups = (p: TrendPoint) => p.seekers + p.companyOwners + p.recruiters;

export const total = (points: TrendPoint[], pick: (p: TrendPoint) => number) =>
  points.reduce((acc, p) => acc + pick(p), 0);

/** Last 7 days vs the 7 before, as a whole percent; null when there is nothing to compare. */
export function weekChange(points: TrendPoint[], pick: (p: TrendPoint) => number): number | null {
  if (points.length < 14) return null;
  const last = total(points.slice(-7), pick);
  const before = total(points.slice(-14, -7), pick);
  return before ? Math.round(((last - before) / before) * 100) : null;
}

/** 404 / 405 = the endpoint isn't deployed yet (BACKEND_REQUESTS #24), not a failure. */
export const trendsMissing = (error: unknown) => {
  const status = (error as { status?: unknown } | undefined)?.status;
  return status === 404 || status === 405;
};
