import { daysSince, formatShortDate } from "@/lib/format";
import type { EmployerScore } from "@/types";
import type { JobSummary } from "../types/job.types";
import { WORK_MODE_LABEL } from "./jobLabels";

// Wording for public job cards / job page (templates 05-job/Main, JobSearch, JobDetail). One place, so a card and
// the job page never say the same thing two ways.

const LAKH = 100_000;
const CLOSING_SOON_DAYS = 7;

/** 800000 → "8", 350000 → "3.5" (lakh, one decimal at most). */
const lakh = (rupees: number) => String(Math.round((rupees / LAKH) * 10) / 10);

/** Yearly ₹ → "₹8–14 LPA" · "₹8 LPA+" · "Up to ₹14 LPA"; null when the company didn't say. */
export function formatSalary(min: number | null, max: number | null): string | null {
  if (min && max) return min === max ? `₹${lakh(min)} LPA` : `₹${lakh(min)}–${lakh(max)} LPA`;
  if (min) return `₹${lakh(min)} LPA+`;
  if (max) return `Up to ₹${lakh(max)} LPA`;
  return null;
}

/** "Fresher" · "0–2 yrs" · "5+ yrs" · "3 yrs"; `long` → "years". */
export function formatExperience(min: number, max: number | null, long = false): string {
  const unit = long ? "years" : "yrs";
  if (min === 0 && max === 0) return "Fresher";
  if (max === null) return `${min}+ ${unit}`;
  if (min === max) return `${min} ${min === 1 && long ? "year" : unit}`;
  return `${min}–${max} ${unit}`;
}

/** Card: "Pune · Hybrid" (city without the state) or "Remote". Job page uses the full city name. */
export function formatPlace(job: Pick<JobSummary, "city" | "workMode">): string {
  if (!job.city) return WORK_MODE_LABEL[job.workMode];
  return `${job.city.name.split(",")[0]} · ${WORK_MODE_LABEL[job.workMode]}`;
}

/** "Replies to 86% in 4 days" (card) / "…of applicants within 4 days" (long) / "New employer". */
export function formatReply(score: EmployerScore, long = false): string {
  if (score.newEmployer || score.replyRatePercent === null) return "New employer";
  return long
    ? `Replies to ${score.replyRatePercent}% of applicants within 4 days`
    : `Replies to ${score.replyRatePercent}% in 4 days`;
}

/** "Today" · "Yesterday" · "3 days ago" · "1 week ago" · "3 weeks ago" · then the date. */
export function formatPosted(iso: string, now = new Date()): string {
  const days = daysSince(iso, now);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 35) {
    const weeks = Math.floor(days / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  return formatShortDate(iso, now);
}

/** Live job ending within a week (template "◷ Closing soon"). */
export const isClosingSoon = (expiresAt: string, now = Date.now()) =>
  Date.parse(expiresAt) - now < CLOSING_SOON_DAYS * 86_400_000;
