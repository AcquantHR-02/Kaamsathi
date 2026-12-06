package com.jobportal.kaamsathi.admin.service;

import com.jobportal.kaamsathi.admin.dto.AdminCompanyDetailResponse;
import com.jobportal.kaamsathi.admin.dto.AdminJobResponse;
import com.jobportal.kaamsathi.application.service.ApplicationService;
import com.jobportal.kaamsathi.auth.service.UserService;
import com.jobportal.kaamsathi.common.dto.NamedRef;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.company.dto.CompanyResponse;
import com.jobportal.kaamsathi.company.dto.EmployerScore;
import com.jobportal.kaamsathi.company.service.CompanyService;
import com.jobportal.kaamsathi.job.dto.AdminJobFilter;
import com.jobportal.kaamsathi.job.dto.JobResponse;
import com.jobportal.kaamsathi.job.service.JobModerationService;
import com.jobportal.kaamsathi.job.service.JobService;
import com.jobportal.kaamsathi.payment.service.SubscriptionService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Admin screens that need data from SEVERAL modules (company + auth + job + application + payment).
 * Lives in the admin module: admin may call every module's services, nothing calls admin.
 */
@Service
public class AdminCompanyService {

    private static final Duration LAST_90_DAYS = Duration.ofDays(90);

    private final CompanyService companyService;
    private final UserService userService;
    private final JobService jobService;
    private final JobModerationService jobModerationService;
    private final ApplicationService applicationService;
    private final SubscriptionService subscriptionService;
    private final Clock clock;

    public AdminCompanyService(CompanyService companyService, UserService userService, JobService jobService,
                               JobModerationService jobModerationService, ApplicationService applicationService,
                               SubscriptionService subscriptionService, Clock clock) {
        this.companyService = companyService;
        this.userService = userService;
        this.jobService = jobService;
        this.jobModerationService = jobModerationService;
        this.applicationService = applicationService;
        this.subscriptionService = subscriptionService;
        this.clock = clock;
    }

    /** GET /api/admin/companies/{id}: any status. Unknown → 404. */
    @Transactional(readOnly = true)
    public AdminCompanyDetailResponse companyDetail(UUID companyId) {
        CompanyResponse company = companyService.getForAdmin(companyId);
        return new AdminCompanyDetailResponse(
                company,
                userService.teamOf(companyId),
                subscriptionService.currentPlan(companyId).orElse(null),
                jobService.countLiveJobs(companyId),
                jobService.countAllByCompany(companyId),
                applicationService.countForCompanySince(companyId, clock.instant().minus(LAST_90_DAYS)));
    }

    /** GET /api/admin/jobs?status=&q=: q matches the title or the company name. Page items enriched in batches. */
    @Transactional(readOnly = true)
    public PageResponse<AdminJobResponse> jobs(AdminJobFilter filter, Integer page, Integer size) {
        String text = (filter.q() == null || filter.q().isBlank()) ? null : filter.q().trim();
        List<UUID> companyIds = text == null ? List.of() : companyService.idsByNameContaining(text);
        AdminJobFilter f = new AdminJobFilter(filter.status(), text, companyIds, filter.companyId(), filter.cityId(),
                filter.categoryId(), filter.workMode(), filter.jobType(), filter.posted());
        PageResponse<JobResponse> jobs = jobModerationService.list(f, page, size);

        Set<UUID> ids = jobs.items().stream().map(JobResponse::companyId).collect(Collectors.toSet());
        Map<UUID, String> names = companyService.namesByIds(ids);
        Map<UUID, EmployerScore> scores = companyService.scoresByIds(ids);
        Map<UUID, Long> counts = applicationService.countByJobIds(jobs.items().stream().map(JobResponse::id).toList());

        List<AdminJobResponse> items = jobs.items().stream().map(j -> new AdminJobResponse(
                j,
                new NamedRef(j.companyId(), names.get(j.companyId())),
                scores.containsKey(j.companyId()) && scores.get(j.companyId()).newEmployer(),
                counts.getOrDefault(j.id(), 0L))).toList();
        return new PageResponse<>(items, jobs.page(), jobs.size(), jobs.totalItems(), jobs.totalPages());
    }
}
