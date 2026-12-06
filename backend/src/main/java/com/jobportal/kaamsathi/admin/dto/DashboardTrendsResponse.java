package com.jobportal.kaamsathi.admin.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * GET /api/admin/dashboard/trends: one point per IST calendar day, oldest first, exactly `days` points
 * (empty days are 0). from = to − (days − 1); to = today in IST (partial day).
 * LocalDate is written as "yyyy-MM-dd".
 */
public record DashboardTrendsResponse(int days, LocalDate from, LocalDate to, List<Point> points) {

    public record Point(
            LocalDate date,
            long seekers,
            long companyOwners,
            long recruiters,
            long applications,
            long jobsPosted,
            long paymentsApproved,
            long revenueRupees
    ) {
    }
}
