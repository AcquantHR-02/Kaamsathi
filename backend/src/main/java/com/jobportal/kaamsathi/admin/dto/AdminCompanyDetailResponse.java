package com.jobportal.kaamsathi.admin.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.jobportal.kaamsathi.auth.dto.UserBrief;
import com.jobportal.kaamsathi.company.dto.CompanyResponse;
import com.jobportal.kaamsathi.payment.dto.CurrentPlanResponse;

import java.util.List;

/**
 * Admin company manage page: all CompanyResponse fields (flat; includes owner, verifiedAt, status reason)
 * + team (owner first) + current plan (null = free tier) + numbers.
 */
public record AdminCompanyDetailResponse(
        @JsonUnwrapped CompanyResponse company,
        List<UserBrief> team,
        CurrentPlanResponse plan,
        long liveJobs,
        long totalJobsPosted,
        long applicationsLast90Days
) {
}
