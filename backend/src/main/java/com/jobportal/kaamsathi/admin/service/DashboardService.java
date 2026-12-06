package com.jobportal.kaamsathi.admin.service;

import com.jobportal.kaamsathi.admin.dto.DashboardResponse;
import com.jobportal.kaamsathi.admin.dto.DashboardTrendsResponse;
import com.jobportal.kaamsathi.application.service.ApplicationService;
import com.jobportal.kaamsathi.auth.service.UserService;
import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;
import com.jobportal.kaamsathi.common.security.Role;
import com.jobportal.kaamsathi.payment.dto.DailyRevenue;
import com.jobportal.kaamsathi.company.entity.CompanyStatus;
import com.jobportal.kaamsathi.company.service.CompanyService;
import com.jobportal.kaamsathi.job.service.JobModerationService;
import com.jobportal.kaamsathi.payment.entity.PaymentStatus;
import com.jobportal.kaamsathi.payment.service.PaymentService;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Admin dashboard: asks each module's SERVICE for its counts (never their tables).
 * admin → every module; no module depends on admin → no cycle.
 * Simple COUNT queries, run on demand (cache later if it ever gets slow).
 */
@Service
public class DashboardService {

    private static final Duration WEEK = Duration.ofDays(7);
    /** Trend days are Indian calendar days (the admins are in India), not UTC days. */
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final Set<Integer> TREND_DAYS = Set.of(7, 30, 90);
    private static final DailyRevenue NO_REVENUE = new DailyRevenue(0, 0);

    private final UserService userService;
    private final CompanyService companyService;
    private final JobModerationService jobModerationService;
    private final ApplicationService applicationService;
    private final PaymentService paymentService;
    private final Clock clock;

    public DashboardService(UserService userService, CompanyService companyService,
                            JobModerationService jobModerationService, ApplicationService applicationService,
                            PaymentService paymentService, Clock clock) {
        this.userService = userService;
        this.companyService = companyService;
        this.jobModerationService = jobModerationService;
        this.applicationService = applicationService;
        this.paymentService = paymentService;
        this.clock = clock;
    }

    public DashboardResponse build() {
        Instant now = clock.instant();
        return new DashboardResponse(
                new DashboardResponse.Users(
                        userService.countByRole(Role.SEEKER),
                        userService.countByRole(Role.COMPANY_OWNER),
                        userService.countByRole(Role.RECRUITER),
                        userService.countByRole(Role.ADMIN),
                        userService.countSuspended(),
                        userService.countCreatedSince(now.minus(WEEK))),
                new DashboardResponse.Companies(
                        companyService.countByStatus(CompanyStatus.PENDING),
                        companyService.countByStatus(CompanyStatus.VERIFIED),
                        companyService.countByStatus(CompanyStatus.REJECTED),
                        companyService.countByStatus(CompanyStatus.SUSPENDED),
                        companyService.countByStatus(CompanyStatus.CLOSED)),
                new DashboardResponse.Jobs(jobModerationService.countLive(),
                        jobModerationService.countExpiringWithin(WEEK)),
                new DashboardResponse.Applications(
                        applicationService.countAll(),
                        applicationService.countSince(now.minus(Duration.ofDays(30)))),
                new DashboardResponse.Payments(
                        paymentService.countByStatus(PaymentStatus.PENDING_APPROVAL),
                        paymentService.countByStatus(PaymentStatus.APPROVED),
                        paymentService.approvedRevenueRupees()),
                now);
    }

    /**
     * Day-by-day numbers for the dashboard chart. Days are IST calendar days; today (partial) is the last point.
     * One grouped query per table (4 in total, whatever `days` is), then missing days are filled with 0.
     * days must be 7, 30 or 90 → else 400 VALIDATION_FAILED.
     */
    public DashboardTrendsResponse trends(int days) {
        if (!TREND_DAYS.contains(days)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "days: must be 7, 30 or 90");
        }
        LocalDate to = LocalDate.now(clock.withZone(IST));
        LocalDate from = to.minusDays(days - 1L);
        // IST day boundaries as UTC instants (the DB stores UTC): [from 00:00 IST, day after `to` 00:00 IST)
        Instant start = from.atStartOfDay(IST).toInstant();
        Instant end = to.plusDays(1).atStartOfDay(IST).toInstant();
        String offset = IST.getRules().getOffset(start).getId();   // "+05:30" (IST has no daylight saving)

        Map<Role, Map<LocalDate, Long>> signups = userService.countSignupsPerDay(start, end, offset);
        Map<LocalDate, Long> applications = applicationService.countPerDay(start, end, offset);
        Map<LocalDate, Long> jobs = jobModerationService.countPostedPerDay(start, end, offset);
        Map<LocalDate, DailyRevenue> payments = paymentService.approvedPerDay(start, end, offset);

        List<DashboardTrendsResponse.Point> points = new ArrayList<>(days);
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            DailyRevenue paid = payments.getOrDefault(day, NO_REVENUE);
            points.add(new DashboardTrendsResponse.Point(
                    day,
                    countOn(signups.get(Role.SEEKER), day),
                    countOn(signups.get(Role.COMPANY_OWNER), day),
                    countOn(signups.get(Role.RECRUITER), day),
                    countOn(applications, day),
                    countOn(jobs, day),
                    paid.approved(),
                    paid.rupees()));
        }
        return new DashboardTrendsResponse(days, from, to, points);
    }

    private static long countOn(Map<LocalDate, Long> perDay, LocalDate day) {
        return perDay == null ? 0 : perDay.getOrDefault(day, 0L);
    }
}
