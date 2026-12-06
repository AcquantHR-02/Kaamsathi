import type { LucideIcon } from "lucide-react";
import { Briefcase, Building2, CircleDot, Database, Package, Users, Wallet } from "lucide-react";
import { formatRupees } from "@/lib/format";
import type { AuditLogEntry } from "../types/admin.types";

// What an audit row acted on: readable name, kind, area, and where to see it now (admin screens' URL filters).

/** Admin area = sidebar section (same names + icons as config/navigation). */
const AREA: Record<string, { label: string; icon: LucideIcon }> = {
  USER: { label: "Users", icon: Users },
  COMPANY: { label: "Companies", icon: Building2 },
  JOB: { label: "Jobs", icon: Briefcase },
  PAYMENT: { label: "Payments", icon: Wallet },
  PLAN: { label: "Plans", icon: Package },
  SKILL: { label: "Master data", icon: Database },
  CITY: { label: "Master data", icon: Database },
  INDUSTRY: { label: "Master data", icon: Database },
  JOB_CATEGORY: { label: "Master data", icon: Database },
};

export const targetArea = (type: string | null) => (type && AREA[type]) || { label: "Other", icon: CircleDot };

const TYPE_LABEL: Record<string, string> = {
  USER: "User",
  COMPANY: "Company",
  JOB: "Job",
  PAYMENT: "Payment",
  PLAN: "Plan",
  SKILL: "Skill",
  CITY: "City",
  INDUSTRY: "Industry",
  JOB_CATEGORY: "Category",
};

/** Master data list key (?list=) per target type. */
const MASTER_LIST: Record<string, string> = {
  SKILL: "skills",
  CITY: "cities",
  INDUSTRY: "industries",
  JOB_CATEGORY: "categories",
};

export const targetTypeLabel = (type: string | null) => (type ? (TYPE_LABEL[type] ?? null) : null);

/** Name snapshot; payment labels come as "Company · Plan · Rs 4999" → rupee format. Old rows → short id. */
export function targetText(entry: Pick<AuditLogEntry, "targetLabel" | "targetId">): string | null {
  if (entry.targetLabel) return entry.targetLabel.replace(/\bRs (\d+)\b/, (_, n: string) => formatRupees(Number(n)));
  return entry.targetId ? `#${entry.targetId.slice(0, 8)}` : null;
}

/** Link to the record's screen, searched for it where the screen supports that. null = no useful page. */
export function targetHref(entry: Pick<AuditLogEntry, "targetType" | "targetLabel">): string | null {
  const q = entry.targetLabel ? encodeURIComponent(entry.targetLabel) : null;
  switch (entry.targetType) {
    case "USER":
      return q ? `/admin/users?q=${q}` : "/admin/users";
    case "COMPANY":
      return q ? `/admin/companies?status=ALL&q=${q}` : "/admin/companies?status=ALL";
    case "JOB":
      return q ? `/admin/jobs?q=${q}` : "/admin/jobs";
    case "PAYMENT":
      return "/admin/payments?status=ALL";
    case "PLAN":
      return "/admin/plans";
    default: {
      const list = entry.targetType ? MASTER_LIST[entry.targetType] : undefined;
      return list ? `/admin/master-data?list=${list}` : null;
    }
  }
}
