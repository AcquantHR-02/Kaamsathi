import type { AuditLogEntry } from "../types/admin.types";

// Turns an audit entry into words. The backend's `action` code (admin/service/AuditActions.java) wins;
// old rows have no action, so their method + path are matched instead. Never shows a raw URL.

export type AuditTone = "ok" | "warn" | "bad" | "info";
type Described = { label: string; tone: AuditTone };

/** action codes like SKILL_CREATED: the type part → the noun used in the label. */
const NOUN: Record<string, string> = {
  SKILL: "skill",
  CITY: "city",
  INDUSTRY: "industry",
  JOB_CATEGORY: "category",
  PLAN: "plan",
};

const ACTIONS: Record<string, Described> = {
  ADMIN_CREATED: { label: "Added admin", tone: "info" },
  USER_SUSPENDED: { label: "Suspended user", tone: "warn" },
  USER_UNSUSPENDED: { label: "Unsuspended user", tone: "ok" },
  USER_DELETED: { label: "Deleted user", tone: "bad" },
  COMPANY_VERIFIED: { label: "Verified company", tone: "ok" },
  COMPANY_REJECTED: { label: "Rejected company", tone: "bad" },
  COMPANY_SUSPENDED: { label: "Suspended company", tone: "warn" },
  COMPANY_UNSUSPENDED: { label: "Unsuspended company", tone: "ok" },
  COMPANY_CLOSED: { label: "Closed company", tone: "bad" },
  OWNERSHIP_TRANSFERRED: { label: "Transferred ownership", tone: "info" },
  JOB_BLOCKED: { label: "Blocked job", tone: "bad" },
  JOB_UNBLOCKED: { label: "Unblocked job", tone: "ok" },
  PAYMENT_APPROVED: { label: "Approved payment", tone: "ok" },
  PAYMENT_REJECTED: { label: "Rejected payment", tone: "bad" },
};

/** <TYPE>_CREATED / _UPDATED / _DEACTIVATED / _ACTIVATED for master data lists and plans. */
function listAction(action: string): Described | null {
  const match = action.match(/^(SKILL|CITY|INDUSTRY|JOB_CATEGORY|PLAN)_(CREATED|UPDATED|DEACTIVATED|ACTIVATED)$/);
  if (!match) return null;
  const noun = NOUN[match[1]];
  const isPlan = match[1] === "PLAN";
  switch (match[2]) {
    case "CREATED":
      return { label: `Added ${noun}`, tone: "info" };
    case "UPDATED":
      return { label: `Edited ${noun}`, tone: "info" };
    case "DEACTIVATED":
      return { label: isPlan ? "Hid plan" : `Deactivated ${noun}`, tone: "warn" };
    default:
      return { label: isPlan ? "Showed plan" : `Activated ${noun}`, tone: "warn" };
  }
}

const ID = "[0-9a-fA-F-]{36}";
const LISTS: Record<string, string> = {
  skills: "SKILL",
  industries: "INDUSTRY",
  categories: "JOB_CATEGORY",
  cities: "CITY",
};

/** Old rows (no `action`): same routes as the backend's AuditActions, mapped to its action codes. */
const ROUTES: { method: string; path: RegExp; action: (m: RegExpMatchArray) => string }[] = [
  { method: "POST", path: /^\/admin\/admins$/, action: () => "ADMIN_CREATED" },
  {
    method: "POST",
    path: new RegExp(`^/admin/users/${ID}/(suspend|unsuspend)$`),
    action: (m) => `USER_${m[1].toUpperCase()}ED`,
  },
  { method: "DELETE", path: new RegExp(`^/admin/users/${ID}$`), action: () => "USER_DELETED" },
  { method: "POST", path: new RegExp(`^/companies/${ID}/verify$`), action: () => "COMPANY_VERIFIED" },
  { method: "POST", path: new RegExp(`^/companies/${ID}/reject$`), action: () => "COMPANY_REJECTED" },
  {
    method: "POST",
    path: new RegExp(`^/admin/companies/${ID}/(suspend|unsuspend|close)$`),
    action: (m) => (m[1] === "close" ? "COMPANY_CLOSED" : `COMPANY_${m[1].toUpperCase()}ED`),
  },
  {
    method: "POST",
    path: new RegExp(`^/admin/companies/${ID}/transfer-ownership$`),
    action: () => "OWNERSHIP_TRANSFERRED",
  },
  {
    method: "POST",
    path: new RegExp(`^/admin/jobs/${ID}/(block|unblock)$`),
    action: (m) => `JOB_${m[1].toUpperCase()}ED`,
  },
  {
    method: "POST",
    path: new RegExp(`^/admin/payments/${ID}/(approve|reject)$`),
    action: (m) => `PAYMENT_${m[1].toUpperCase()}${m[1] === "approve" ? "D" : "ED"}`,
  },
  { method: "POST", path: /^\/admin\/plans$/, action: () => "PLAN_CREATED" },
  { method: "PUT", path: new RegExp(`^/admin/plans/${ID}$`), action: () => "PLAN_UPDATED" },
  {
    method: "POST",
    path: new RegExp(`^/admin/plans/${ID}/(activate|deactivate)$`),
    action: (m) => `PLAN_${m[1].toUpperCase()}D`,
  },
  {
    method: "POST",
    path: /^\/masterdata\/(skills|industries|categories|cities)$/,
    action: (m) => `${LISTS[m[1]]}_CREATED`,
  },
  {
    method: "PUT",
    path: new RegExp(`^/masterdata/(skills|industries|categories|cities)/${ID}$`),
    action: (m) => `${LISTS[m[1]]}_UPDATED`,
  },
  {
    method: "POST",
    path: new RegExp(`^/masterdata/(skills|industries|categories|cities)/${ID}/(activate|deactivate)$`),
    action: (m) => `${LISTS[m[1]]}_${m[2].toUpperCase()}D`,
  },
];

function actionFromRoute(method: string, rawPath: string): string | null {
  const path = rawPath.replace(/^\/api/, "");
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = path.match(route.path);
    if (match) return route.action(match);
  }
  return null;
}

/** "SOMETHING_NEW_DONE" → "Something new done": a code the frontend doesn't know yet still reads as words. */
const humanize = (code: string) => code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, " ");

export function describeAudit(entry: Pick<AuditLogEntry, "method" | "path" | "action">): Described {
  const action = entry.action ?? actionFromRoute(entry.method, entry.path);
  if (!action) return { label: "Other admin action", tone: "info" };
  return ACTIONS[action] ?? listAction(action) ?? { label: humanize(action), tone: "info" };
}
