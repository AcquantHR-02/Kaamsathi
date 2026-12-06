import type { BadgeTone } from "@/components/ui/StatusBadge";
import type { PaymentStatus } from "../types/payment.types";

/** Backend statuses shown as-is, with the template's glyphs (08-payment/AdminBillingHistory). */
export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  /* Short like AdminBillingHistory: "Pending approval" overflows the shared badge width, so badges looked uneven. */
  PENDING_APPROVAL: { label: "◷ Pending", tone: "warn" },
  APPROVED: { label: "✓ Approved", tone: "ok" },
  REJECTED: { label: "✕ Rejected", tone: "bad" },
};

export const isPaymentStatus = (value: string | null): value is PaymentStatus =>
  value !== null && value in PAYMENT_STATUS;

/** Admin-only proof route (BFF → backend, `no-store`); fetched as a blob because it needs the session. */
export const paymentScreenshotPath = (id: string) => `/api/admin/payments/${id}/screenshot`;
