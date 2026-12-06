import type { NamedRef } from "@/types";

// Mirrors backend payment DTOs (payment/dto).

export type PaymentStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED";

/** PaymentRequestResponse: admin queue, billing history, approve / reject replies. */
export interface PaymentRequest {
  id: string;
  companyId: string;
  company: NamedRef;
  plan: NamedRef;
  /** Whole rupees, copied from the plan price when paid. */
  amountRupees: number;
  transactionId: string;
  screenshotFileId: string | null;
  /** Admin: the proof can be opened (`GET /admin/payments/{id}/screenshot`). */
  hasScreenshot: boolean;
  status: PaymentStatus;
  /** Only when REJECTED. */
  rejectionReason: string | null;
  createdAt: string;
  /** Null while PENDING_APPROVAL. */
  reviewedAt: string | null;
  /** Pending: a paid period still runs, so the new one queues after it. Approved: it started after an earlier one. */
  renewal: boolean;
  /** Admin who approved / rejected; null = pending or approved by the system. */
  reviewedBy: NamedRef | null;
  /** Approved: the subscription it made. Pending: what approving NOW would give. Rejected: null. */
  period: { startsAt: string; endsAt: string } | null;
}

/** `GET /admin/payments` (newest first). */
export interface AdminPaymentsParams {
  status?: PaymentStatus;
  companyId?: string;
  planId?: string;
  /** Company name or transaction ID contains. */
  q?: string;
  /** Sent between (IST dates, yyyy-MM-dd, inclusive). */
  from?: string;
  to?: string;
  page: number;
  size: number;
}

/** PlanResponse. Companies see active plans, cheapest first. */
export interface Plan {
  id: string;
  name: string;
  priceRupees: number;
  durationDays: number;
  jobSlots: number;
  recruiterSeats: number;
  active: boolean;
}

/** PlanRequest (create + edit). Editing never changes subscriptions already bought. */
export type PlanInput = Omit<Plan, "id" | "active">;
