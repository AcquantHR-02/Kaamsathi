package com.jobportal.kaamsathi.job.dto;

/**
 * Home page facts strip (#27, public).
 * applicationsAnsweredPercent = share of the last 90 days' applications answered (moved or rejected) within
 * 4 days, all companies together (same rule as the employer score); null = nothing to count yet.
 */
public record JobStatsResponse(
        long liveJobs,                       // ACTIVE, not expired, company not suspended
        long verifiedCompanies,
        long jobsPostedThisWeek,             // created in the last 7 days (any status now)
        Integer applicationsAnsweredPercent
) {
}
