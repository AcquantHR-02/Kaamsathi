import { cleanParams } from "@/lib/cleanParams";
import { baseApi } from "@/store/baseApi";
import type { PageResponse } from "@/types";
import type { AdminPaymentsParams, PaymentRequest, Plan, PlanInput } from "../types/payment.types";

const PLANS = { type: "Plan" as const, id: "LIST" };
const PENDING = { type: "Payment" as const, id: "PENDING" };
const HISTORY = { type: "Payment" as const, id: "HISTORY" };

/** Approve / reject change both lists, the dashboard counts, the audit trail and the company's plan. */
const afterReview = (companyId: string) => [
  PENDING,
  HISTORY,
  "Dashboard" as const,
  "AuditLog" as const,
  { type: "Company" as const, id: companyId },
];

export const paymentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** Admin: payments waiting for approval, oldest first (plain list). */
    pendingPayments: builder.query<PaymentRequest[], void>({
      query: () => "/admin/payments/pending",
      providesTags: [PENDING],
    }),
    /** Admin billing history: every payment, filter by status / company, newest first. */
    adminPayments: builder.query<PageResponse<PaymentRequest>, AdminPaymentsParams>({
      query: (params) => ({ url: "/admin/payments", params: cleanParams(params) }),
      providesTags: [HISTORY],
    }),
    /** PENDING_APPROVAL → APPROVED: subscription starts (or queues after the current one); owner is emailed. */
    approvePayment: builder.mutation<PaymentRequest, { id: string; companyId: string }>({
      query: ({ id }) => ({ url: `/admin/payments/${id}/approve`, method: "POST" }),
      invalidatesTags: (_r, error, { companyId }) => (error ? [] : afterReview(companyId)),
    }),
    /** PENDING_APPROVAL → REJECTED with a reason the owner sees (max 500); they may pay again. */
    rejectPayment: builder.mutation<PaymentRequest, { id: string; companyId: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/admin/payments/${id}/reject`, method: "POST", body: { reason } }),
      invalidatesTags: (_r, error, { companyId }) => (error ? [] : afterReview(companyId)),
    }),

    /** Admin: every plan (hidden too), cheapest first. */
    adminPlans: builder.query<Plan[], void>({
      query: () => "/admin/plans",
      providesTags: [PLANS],
    }),
    addPlan: builder.mutation<Plan, PlanInput>({
      query: (body) => ({ url: "/admin/plans", method: "POST", body }),
      invalidatesTags: (_r, error) => (error ? [] : [PLANS, "AuditLog"]),
    }),
    updatePlan: builder.mutation<Plan, { id: string } & PlanInput>({
      query: ({ id, ...body }) => ({ url: `/admin/plans/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, error) => (error ? [] : [PLANS, "AuditLog"]),
    }),
    setPlanActive: builder.mutation<Plan, { id: string; active: boolean }>({
      query: ({ id, active }) => ({ url: `/admin/plans/${id}/${active ? "activate" : "deactivate"}`, method: "POST" }),
      invalidatesTags: (_r, error) => (error ? [] : [PLANS, "AuditLog"]),
    }),
  }),
});

export const {
  usePendingPaymentsQuery,
  useAdminPaymentsQuery,
  useApprovePaymentMutation,
  useRejectPaymentMutation,
  useAdminPlansQuery,
  useAddPlanMutation,
  useUpdatePlanMutation,
  useSetPlanActiveMutation,
} = paymentApi;
