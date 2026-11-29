import { baseApi } from "@/store/baseApi";
import type { PageResponse } from "@/types";
import type { AdminJob, AdminJobsParams, Job } from "../types/job.types";

const ADMIN_JOBS = { type: "Job" as const, id: "ADMIN_LIST" };

export const jobApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** Admin moderation list: every company's jobs, newest first. Empty filters are dropped from the URL. */
    adminJobs: builder.query<PageResponse<AdminJob>, AdminJobsParams>({
      query: (params) => ({
        url: "/admin/jobs",
        params: Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== "")),
      }),
      providesTags: [ADMIN_JOBS],
    }),
    /** → BLOCKED: gone from search at once; a live job's waiting applicants get the polite closing message. */
    blockJob: builder.mutation<Job, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/admin/jobs/${id}/block`, method: "POST", body: { reason } }),
      invalidatesTags: (_r, error) => (error ? [] : [ADMIN_JOBS, "AuditLog", "Dashboard"]),
    }),
    /** BLOCKED → CLOSED (not ACTIVE): the company decides whether to reopen it. */
    unblockJob: builder.mutation<Job, string>({
      query: (id) => ({ url: `/admin/jobs/${id}/unblock`, method: "POST" }),
      invalidatesTags: (_r, error) => (error ? [] : [ADMIN_JOBS, "AuditLog", "Dashboard"]),
    }),
  }),
});

export const { useAdminJobsQuery, useBlockJobMutation, useUnblockJobMutation } = jobApi;
