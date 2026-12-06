import { cleanParams } from "@/lib/cleanParams";
import { baseApi } from "@/store/baseApi";
import type { PageResponse } from "@/types";
import type {
  AdminCompaniesParams,
  AdminCompanyDetail,
  Company,
  PublicCompaniesParams,
  PublicCompany,
} from "../types/company.types";

/** Logo for <img>: public, same-origin BFF route; `v` busts the browser cache when the logo changes. */
export const companyLogoUrl = (c: { id: string; logoFileId: string | null }) =>
  c.logoFileId ? `/api/companies/${c.id}/logo?v=${c.logoFileId}` : null;

const PENDING = { type: "Company" as const, id: "PENDING" };
const ADMIN_LIST = { type: "Company" as const, id: "ADMIN_LIST" };

/** After any admin write: lists, that company's detail, counts, audit trail. Jobs too when visibility changes. */
const afterWrite = (id: string, jobs = false) => [
  PENDING,
  ADMIN_LIST,
  { type: "Company" as const, id },
  "Dashboard" as const,
  "AuditLog" as const,
  ...(jobs ? ["Job" as const] : []),
];

export const companyApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** Public company list (no sign-in, #26): VERIFIED only, most live jobs first. */
    publicCompanies: builder.query<PageResponse<PublicCompany>, PublicCompaniesParams>({
      query: (params) => ({ url: "/companies", params: cleanParams(params) }),
      providesTags: [{ type: "Company", id: "PUBLIC_LIST" }],
    }),
    /** Public company page (no sign-in). 404 unless VERIFIED. */
    publicCompany: builder.query<PublicCompany, string>({
      query: (id) => `/companies/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Company", id }],
    }),
    /** Admin: companies waiting for verification, oldest submit first (plain list, no paging). */
    pendingCompanies: builder.query<Company[], void>({
      query: () => "/companies/pending",
      providesTags: [PENDING],
    }),
    /** Admin: every company, filter by status / name, newest first. Items carry `owner`. */
    adminCompanies: builder.query<PageResponse<Company>, AdminCompaniesParams>({
      query: (params) => ({ url: "/admin/companies", params: cleanParams(params) }),
      providesTags: [ADMIN_LIST],
    }),
    /** Admin: one company in any status + team (owner first), plan, numbers. */
    adminCompany: builder.query<AdminCompanyDetail, string>({
      query: (id) => `/admin/companies/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Company", id }],
    }),
    /** PENDING → VERIFIED: the owner is emailed and can post jobs. */
    verifyCompany: builder.mutation<Company, string>({
      query: (id) => ({ url: `/companies/${id}/verify`, method: "POST" }),
      invalidatesTags: (_r, error, id) => (error ? [] : afterWrite(id)),
    }),
    /** PENDING → REJECTED with a reason the owner sees; they can fix and resubmit. */
    rejectCompany: builder.mutation<Company, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/companies/${id}/reject`, method: "POST", body: { reason } }),
      invalidatesTags: (_r, error, { id }) => (error ? [] : afterWrite(id)),
    }),
    /** Admin, any VERIFIED company: jobs hidden from search (not closed), team read-only. Undo = unsuspend. */
    suspendCompany: builder.mutation<Company, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/admin/companies/${id}/suspend`, method: "POST", body: { reason } }),
      invalidatesTags: (_r, error, { id }) => (error ? [] : afterWrite(id, true)),
    }),
    /** SUSPENDED → VERIFIED: its jobs show again. */
    unsuspendCompany: builder.mutation<Company, string>({
      query: (id) => ({ url: `/admin/companies/${id}/unsuspend`, method: "POST" }),
      invalidatesTags: (_r, error, id) => (error ? [] : afterWrite(id, true)),
    }),
    /** Main admin only, final: live jobs + waiting applications closed, recruiters removed, plan cancelled. */
    closeCompany: builder.mutation<Company, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/admin/companies/${id}/close`, method: "POST", body: { reason } }),
      invalidatesTags: (_r, error, { id }) => (error ? [] : [...afterWrite(id, true), "User"]),
    }),
    /** Hands the company to one of its ACTIVE recruiters; the old owner becomes a recruiter. */
    transferCompanyOwnership: builder.mutation<Company, { id: string; newOwnerId: string }>({
      query: ({ id, newOwnerId }) => ({
        url: `/admin/companies/${id}/transfer-ownership`,
        method: "POST",
        body: { newOwnerId },
      }),
      invalidatesTags: (_r, error, { id }) => (error ? [] : [...afterWrite(id), "User"]),
    }),
  }),
});

export const {
  usePublicCompaniesQuery,
  usePublicCompanyQuery,
  usePendingCompaniesQuery,
  useAdminCompaniesQuery,
  useAdminCompanyQuery,
  useVerifyCompanyMutation,
  useRejectCompanyMutation,
  useSuspendCompanyMutation,
  useUnsuspendCompanyMutation,
  useCloseCompanyMutation,
  useTransferCompanyOwnershipMutation,
} = companyApi;
