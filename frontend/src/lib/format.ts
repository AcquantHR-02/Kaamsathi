// The ONE place that formats dates and money. Backend sends UTC instants; India reads IST.

const IST = "Asia/Kolkata";

const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dateFmt = new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric" });
const dayMonthFmt = new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "short" });
const yearFmt = new Intl.DateTimeFormat("en-IN", { timeZone: IST, year: "numeric" });
const dateTimeYearFmt = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const timeFmt = new Intl.DateTimeFormat("en-IN", { timeZone: IST, hour: "2-digit", minute: "2-digit", hour12: false });
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: IST }); // YYYY-MM-DD
const countFmt = new Intl.NumberFormat("en-IN");

// Newer ICU writes September as "Sept" in en-IN; the design uses three-letter months everywhere.
const tidy = (text: string) => text.replace("Sept", "Sep").replace(" at ", ", ");

/** "21 Nov, 11:42" (IST). */
export const formatDateTime = (iso: string) => tidy(dateTimeFmt.format(new Date(iso)));

/** "2 Oct 2026, 19:40" (IST). */
export const formatDateTimeYear = (iso: string) => tidy(dateTimeYearFmt.format(new Date(iso)));

/** "14:35" (IST). */
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));

/** "21 Nov 2026" (IST). */
export const formatDate = (iso: string) => tidy(dateFmt.format(new Date(iso)));

/** "20 Nov" this year (IST), else "10 Sep 2025". */
export function formatShortDate(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const sameYear = yearFmt.format(date) === yearFmt.format(now);
  return tidy((sameYear ? dayMonthFmt : dateFmt).format(date));
}

/** Indian grouping: 12,480 · 1,25,000. */
export const formatCount = (n: number) => countFmt.format(n);

/** Whole rupees: "₹1,499". */
export const formatRupees = (n: number) => `₹${countFmt.format(n)}`;

/** Calendar days between an instant and now, counted in IST (so 11 pm → 1 am is "1 day"). */
export function daysSince(iso: string, now = new Date()): number {
  const day = (d: Date) => Date.parse(dayKeyFmt.format(d));
  return Math.max(0, Math.round((day(now) - day(new Date(iso))) / 86_400_000));
}

/** "just now" · "12 min ago" · "3 h ago" · "2 days ago"; null after a week (the date says enough then). */
export function timeAgo(iso: string, now = Date.now()): string | null {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days <= 7 ? `${days} ${days === 1 ? "day" : "days"} ago` : null;
}

/** "today" · "1 day" · "5 days". */
export function daysLabel(iso: string): string {
  const days = daysSince(iso);
  return days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"}`;
}

const isoDateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: IST });
/** IST calendar date "2026-12-06": compares an instant with a date filter (same days the backend uses). */
export const istDate = (iso: string) => isoDateFmt.format(new Date(iso));
