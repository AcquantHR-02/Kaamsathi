"use client";

import { ADMIN_NAV, type NavItem } from "@/config/navigation";
import { useDashboardQuery } from "../api/adminApi";

const COMPANIES = "/admin/companies";
const PAYMENTS = "/admin/payments";

/**
 * Admin sidebar links + "waiting" counts (template 11-admin nav badges). Reuses the dashboard numbers, which
 * every review action already invalidates, so the badges update after verify / approve without extra calls.
 */
export function useAdminNav(): NavItem[] {
  const { data } = useDashboardQuery();
  // Optional chaining: the shell must never break because the counts reply is missing or odd.
  const counts: Record<string, number | undefined> = {
    [COMPANIES]: data?.companies?.pending,
    [PAYMENTS]: data?.payments?.pendingApproval,
  };
  if (!data) return ADMIN_NAV;

  return ADMIN_NAV.map((item) => (item.href in counts ? { ...item, count: counts[item.href] } : item));
}
