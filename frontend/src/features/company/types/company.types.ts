import type { Role, UserStatus } from "@/types";

// Mirrors backend company DTOs (company/dto, admin/dto).

/** PENDING → VERIFIED | REJECTED; VERIFIED ⇄ SUSPENDED (admin, undoable); any → CLOSED (final, never deleted). */
export type CompanyStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED" | "CLOSED";

/** Public reply badge: "Replies to X% within 4 days" or "New employer" (< 10 applications). */
export interface EmployerScore {
  replyRatePercent: number | null;
  basedOnApplications: number;
  newEmployer: boolean;
}

/** UserBrief: a company's owner / team member (admin replies only). */
export interface CompanyMember {
  id: string;
  email: string;
  /** null only for old accounts that never set one. */
  fullName: string | null;
  role: Role;
  status: UserStatus;
  emailVerified: boolean;
}

export interface Company {
  id: string;
  /** null once the owner of a CLOSED company deleted their account. */
  ownerId: string | null;
  name: string;
  gstin: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  location: string | null;
  logoFileId: string | null;
  status: CompanyStatus;
  /** Only when REJECTED. */
  rejectionReason: string | null;
  /** Why it was SUSPENDED / CLOSED. */
  statusReason: string | null;
  closedAt: string | null;
  /** Last sent for review. */
  submittedAt: string | null;
  /** The last submit came after a rejection. */
  resubmitted: boolean;
  verifiedAt: string | null;
  responseScore: EmployerScore;
  createdAt: string;
  /** Admin replies only (queue, list, detail). */
  owner?: CompanyMember | null;
}

/** CurrentPlanResponse; null on the free tier. */
export interface CompanyPlan {
  planId: string;
  name: string;
  endsAt: string;
  inGracePeriod: boolean;
}

/** AdminCompanyDetailResponse (GET /admin/companies/{id}): any status. */
export interface AdminCompanyDetail extends Company {
  /** Owner first. */
  team: CompanyMember[];
  plan: CompanyPlan | null;
  liveJobs: number;
  totalJobsPosted: number;
  applicationsLast90Days: number;
}

export interface AdminCompaniesParams {
  status?: CompanyStatus;
  /** Name contains. */
  q?: string;
  page?: number;
  size?: number;
}
