import type { EmployerScore, NamedRef } from "@/types";

// Mirrors backend job DTOs (job/dto, admin/dto/AdminJobResponse).

export type JobStatus = "DRAFT" | "ACTIVE" | "CLOSED" | "EXPIRED" | "BLOCKED";
export type WorkMode = "REMOTE" | "HYBRID" | "ONSITE";
export type JobType = "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT";

/** JobResponse. Salaries are whole rupees per YEAR (backend V8 `jobs.salary_min/max`). */
export interface Job {
  id: string;
  companyId: string;
  /** Recruiter / owner who posted it; null if that account was deleted. */
  createdBy: string | null;
  title: string;
  description: string;
  categoryId: string;
  /** null for REMOTE jobs. */
  cityId: string | null;
  workMode: WorkMode;
  jobType: JobType;
  experienceMin: number;
  experienceMax: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  skillIds: string[];
  status: JobStatus;
  expiresAt: string;
  /** Only when CLOSED / EXPIRED. */
  closedAt: string | null;
  /** Only when BLOCKED by an admin. */
  blockedReason: string | null;
  createdAt: string;
}

/** AdminJobResponse: JobResponse (flat) + names and counts for the moderation table. */
export interface AdminJob extends Job {
  company: NamedRef;
  /** Fewer than 10 counted applications: no reply score yet. */
  newEmployer: boolean;
  applications: number;
}

/** JobSummaryResponse: one public job card (search, home, saved). No description. */
export interface JobSummary {
  id: string;
  title: string;
  /** logoFileId (#26): null = no logo → initials. */
  company: NamedRef & { logoFileId: string | null };
  employerScore: EmployerScore;
  category: NamedRef;
  /** null for REMOTE; name like "Pune, Maharashtra". */
  city: NamedRef | null;
  workMode: WorkMode;
  jobType: JobType;
  experienceMin: number;
  experienceMax: number | null;
  /** Whole rupees per year. */
  salaryMin: number | null;
  salaryMax: number | null;
  /** Sorted by name. */
  skills: NamedRef[];
  createdAt: string;
  expiresAt: string;
}

/** JobDetailResponse: GET /api/jobs/{id} (live jobs only, else 404 JOB_NOT_FOUND). */
export interface JobDetail {
  job: JobSummary;
  /** Plain text written by the recruiter (paragraphs and "- " bullet lines). */
  description: string;
}

/**
 * GET /api/jobs filters (JobSearchFilter). All optional; combined with AND.
 * experience = the seeker's years (job range must include it); salaryMin = lowest yearly ₹ wanted.
 */
export interface JobSearchParams {
  q?: string;
  /** One company's live jobs (company page, #26). */
  companyId?: string;
  cityId?: string;
  categoryId?: string;
  skillId?: string;
  workMode?: WorkMode;
  jobType?: JobType;
  experience?: number;
  salaryMin?: number;
  page?: number;
  size?: number;
}

export interface AdminJobsParams {
  status?: JobStatus;
  /** Title or company name contains. */
  q?: string;
  companyId?: string;
  cityId?: string;
  categoryId?: string;
  workMode?: WorkMode;
  jobType?: JobType;
  /** Posted between (IST dates, yyyy-MM-dd, inclusive). */
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

/** GET /api/jobs/stats (#27): platform facts for Home. Cached 5 min by the backend. */
export interface JobStats {
  liveJobs: number;
  verifiedCompanies: number;
  /** Created in the last 7 days. */
  jobsPostedThisWeek: number;
  /** Share of last-90-day applications that got a reply before auto-close; null = too few to say. */
  applicationsAnsweredPercent: number | null;
}

export interface FacetItem {
  id: string;
  name: string;
  count: number;
}

/** GET /api/jobs/facets (#27): live-job counts, biggest first, zero counts left out. */
export interface JobFacets {
  categories: FacetItem[];
  /** Name like "Pune, Maharashtra"; remote jobs have no city. */
  cities: FacetItem[];
  workModes: Partial<Record<WorkMode, number>>;
  jobTypes: Partial<Record<JobType, number>>;
}
