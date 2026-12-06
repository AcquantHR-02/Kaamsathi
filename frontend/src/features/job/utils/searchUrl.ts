import { ROUTES } from "@/config/constants";
import type { JobSearchParams, JobType, WorkMode } from "../types/job.types";
import { JOB_TYPE_LABEL, WORK_MODE_LABEL } from "./jobLabels";

// Search state lives in the URL (/jobs?q=java&city=…&mode=HYBRID…): reload, back button and shared links all show
// the same results. City / skill keep their name next to the id so the chips can label them without a lookup.

export const SEARCH_PAGE_SIZE = 10;

/** "Minimum salary" options of the template, in lakh per year. */
export const SALARY_OPTIONS = [6, 10, 15] as const;

export interface SearchState {
  q: string;
  cityId?: string;
  cityName?: string;
  categoryId?: string;
  skillId?: string;
  skillName?: string;
  workMode?: WorkMode;
  jobType?: JobType;
  /** Seeker's years. */
  experience?: number;
  /** Lakh per year (URL-friendly: salary=6 → ₹6 LPA+). */
  salaryLpa?: number;
  /** 0-based (URL shows 1-based). */
  page: number;
}

const isWorkMode = (v: string | null): v is WorkMode => !!v && v in WORK_MODE_LABEL;
const isJobType = (v: string | null): v is JobType => !!v && v in JOB_TYPE_LABEL;

/** Whole number in [min, max], else undefined (a hand-edited URL never breaks the page). */
function int(v: string | null, min: number, max: number): number | undefined {
  if (v === null || v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}

const text = (v: string | null) => v?.trim() || undefined;

export function parseSearch(params: URLSearchParams): SearchState {
  const cityId = text(params.get("city"));
  const skillId = text(params.get("skill"));
  return {
    q: params.get("q")?.trim() ?? "",
    cityId,
    cityName: cityId ? text(params.get("cityName")) : undefined,
    categoryId: text(params.get("category")),
    skillId,
    skillName: skillId ? text(params.get("skillName")) : undefined,
    workMode: isWorkMode(params.get("mode")) ? (params.get("mode") as WorkMode) : undefined,
    jobType: isJobType(params.get("type")) ? (params.get("type") as JobType) : undefined,
    experience: int(params.get("exp"), 0, 50),
    salaryLpa: int(params.get("salary"), 1, 200),
    page: (int(params.get("page"), 1, 10_000) ?? 1) - 1,
  };
}

/** `/jobs?…` for a state; empty values are left out. */
export function searchHref(state: Partial<SearchState>): string {
  const pairs: [string, string | number | undefined][] = [
    ["q", state.q?.trim()],
    ["city", state.cityId],
    ["cityName", state.cityId ? state.cityName : undefined],
    ["category", state.categoryId],
    ["skill", state.skillId],
    ["skillName", state.skillId ? state.skillName : undefined],
    ["mode", state.workMode],
    ["type", state.jobType],
    ["exp", state.experience],
    ["salary", state.salaryLpa],
    ["page", state.page ? state.page + 1 : undefined],
  ];
  const query = new URLSearchParams();
  for (const [key, value] of pairs) if (value !== undefined && value !== "") query.set(key, String(value));
  const qs = query.toString();
  return qs ? `${ROUTES.JOBS}?${qs}` : ROUTES.JOBS;
}

export function toApiParams(state: SearchState): JobSearchParams {
  return {
    q: state.q || undefined,
    cityId: state.cityId,
    categoryId: state.categoryId,
    skillId: state.skillId,
    workMode: state.workMode,
    jobType: state.jobType,
    experience: state.experience,
    salaryMin: state.salaryLpa ? state.salaryLpa * 100_000 : undefined,
    page: state.page,
    size: SEARCH_PAGE_SIZE,
  };
}

/**
 * Facet params for one filter group: every filter EXCEPT that group's own, so its options count what picking
 * them would give ("Remote (248)" while Hybrid is chosen), not 0. Groups with nothing chosen share one request.
 */
export function toFacetParams(state: SearchState, without?: "workMode" | "jobType" | "categoryId") {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- page / size are not facet params
  const { page, size, ...params } = toApiParams(state);
  if (without) delete params[without];
  return params;
}

/** Any filter besides the keyword / city (drives "Clear all"). */
export const hasFilters = (s: SearchState) =>
  !!(s.categoryId || s.skillId || s.workMode || s.jobType || s.experience !== undefined || s.salaryLpa);
