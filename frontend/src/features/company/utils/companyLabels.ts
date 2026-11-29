import type { BadgeTone } from "@/components/ui/StatusBadge";
import type { CompanyStatus } from "../types/company.types";

/** Backend statuses shown as-is, with the template's glyphs. */
export const COMPANY_STATUS: Record<CompanyStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "◷ Pending", tone: "warn" },
  VERIFIED: { label: "✓ Verified", tone: "ok" },
  REJECTED: { label: "✕ Rejected", tone: "bad" },
  SUSPENDED: { label: "⏸ Suspended", tone: "bad" },
  CLOSED: { label: "— Closed", tone: "neutral" },
};

export const isCompanyStatus = (value: string | null): value is CompanyStatus =>
  value !== null && value in COMPANY_STATUS;

/** Public logo route (BFF → backend); null = show initials. */
export const companyLogoUrl = (company: { id: string; logoFileId: string | null }) =>
  company.logoFileId ? `/api/companies/${company.id}/logo` : undefined;
