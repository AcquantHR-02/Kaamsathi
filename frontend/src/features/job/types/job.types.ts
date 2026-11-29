import type { NamedRef } from "@/types";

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

export interface AdminJobsParams {
  status?: JobStatus;
  /** Title or company name contains. */
  q?: string;
  page?: number;
  size?: number;
}
