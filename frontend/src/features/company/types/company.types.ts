import type { EmployerScore, Role, UserStatus } from "@/types";

// Mirrors backend company DTOs (company/dto, admin/dto).

export type { EmployerScore };

/** PENDING → VERIFIED | REJECTED; VERIFIED ⇄ SUSPENDED (admin, undoable); any → CLOSED (final, never deleted). */
export type CompanyStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED" | "CLOSED";

/** PublicCompanyResponse: GET /api/companies/{id}, no sign-in, VERIFIED companies only (else 404). */
export interface PublicCompany {
  id: string;
  name: string;
  industry: string | null;
  size: string | null;
  location: string | null;
  website: string | null;
  /** null = no logo; image at /api/companies/{id}/logo. */
  logoFileId: string | null;
  responseScore: EmployerScore;
  /** ACTIVE, not expired. */
  liveJobs: number;
  /** Registered on Kaamsathi. */
  memberSince: string;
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
  /** Registered between (IST dates, yyyy-MM-dd, inclusive). */
  from?: string;
  to?: string;
  /** ACTIVE = a paid plan is running now (grace included); NONE = free tier. */
  plan?: "ACTIVE" | "NONE";
  page?: number;
  size?: number;
}

/** GET /api/companies (#26): public list of VERIFIED companies, most live jobs first. */
export interface PublicCompaniesParams {
  q?: string;
  industryId?: string;
  page?: number;
  size?: number;
}
