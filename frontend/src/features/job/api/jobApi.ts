import { cleanParams } from "@/lib/cleanParams";
import { baseApi } from "@/store/baseApi";
import type { PageResponse } from "@/types";
import type {
  AdminJob,
  AdminJobsParams,
  Job,
  JobDetail,
  JobFacets,
  JobSearchParams,
  JobStats,
  JobSummary,
} from "../types/job.types";

// Public (search, job page) + admin (moderation) job endpoints.

const ADMIN_JOBS = { type: "Job" as const, id: "ADMIN_LIST" };
const PUBLIC_JOBS = { type: "Job" as const, id: "PUBLIC" };

/** Drops empty filters so the URL (and RTK's cache key) only carries what was chosen. */

export const jobApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    /** Public search (no sign-in): live jobs, best keyword match first, then newest; reply rate = gentle boost. */
    searchJobs: builder.query<PageResponse<JobSummary>, JobSearchParams>({
      query: (params) => ({ url: "/jobs", params: cleanParams(params) }),
      providesTags: [PUBLIC_JOBS],
    }),
    /** Home facts (#27). */
    jobStats: builder.query<JobStats, void>({
      query: () => "/jobs/stats",
      providesTags: [PUBLIC_JOBS],
    }),
    /** Live-job counts per category / city / mode / type for the same filters as search (#27). */
    jobFacets: builder.query<JobFacets, Omit<JobSearchParams, "page" | "size"> | void>({
      query: (params) => ({ url: "/jobs/facets", params: cleanParams(params ?? {}) }),
      providesTags: [PUBLIC_JOBS],
    }),
    /** Public job page. 404 JOB_NOT_FOUND when closed / expired / blocked / company suspended. */
    jobDetail: builder.query<JobDetail, string>({
      query: (id) => `/jobs/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Job", id }],
    }),
    /** Admin moderation list: every company's jobs, newest first. Empty filters are dropped from the URL. */
    adminJobs: builder.query<PageResponse<AdminJob>, AdminJobsParams>({
      query: (params) => ({ url: "/admin/jobs", params: cleanParams(params) }),
      providesTags: [ADMIN_JOBS],
    }),
    /** → BLOCKED: gone from search at once; a live job's waiting applicants get the polite closing message. */
    blockJob: builder.mutation<Job, { id: string; reason: string }>({
      query: ({ id, reason }) => ({ url: `/admin/jobs/${id}/block`, method: "POST", body: { reason } }),
      invalidatesTags: (_r, error) => (error ? [] : [ADMIN_JOBS, PUBLIC_JOBS, "AuditLog", "Dashboard"]),
    }),
    /** BLOCKED → CLOSED (not ACTIVE): the company decides whether to reopen it. */
    unblockJob: builder.mutation<Job, string>({
      query: (id) => ({ url: `/admin/jobs/${id}/unblock`, method: "POST" }),
      invalidatesTags: (_r, error) => (error ? [] : [ADMIN_JOBS, "AuditLog", "Dashboard"]),
    }),
  }),
});

export const {
  useSearchJobsQuery,
  useJobStatsQuery,
  useJobFacetsQuery,
  useJobDetailQuery,
  useAdminJobsQuery,
  useBlockJobMutation,
  useUnblockJobMutation,
} = jobApi;
