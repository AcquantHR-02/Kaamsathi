package com.jobportal.kaamsathi.job.service;

import com.jobportal.kaamsathi.common.dto.DailyCount;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;
import com.jobportal.kaamsathi.common.util.Paging;
import com.jobportal.kaamsathi.job.dto.AdminJobFilter;
import com.jobportal.kaamsathi.job.dto.JobResponse;
import com.jobportal.kaamsathi.job.entity.Job;
import com.jobportal.kaamsathi.job.entity.JobStatus;
import com.jobportal.kaamsathi.job.event.JobBlocked;
import com.jobportal.kaamsathi.job.event.JobClosed;
import com.jobportal.kaamsathi.job.repository.JobRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Collection;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

/**
 * Admin moderation of jobs (admin actions live in the module that owns the data).
 * BLOCKED job: gone from search + job page (they show only ACTIVE), company can't edit / reopen.
 */
@Service
public class JobModerationService {

    private final JobRepository jobRepository;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public JobModerationService(JobRepository jobRepository, ApplicationEventPublisher events, Clock clock) {
        this.jobRepository = jobRepository;
        this.events = events;
        this.clock = clock;
    }

    /**
     * Admin list with search. q null = no search; else title contains q OR company id in companyIds
     * (the caller finds companies by name, the job module never reads the companies table).
     */
    @Transactional(readOnly = true)
    public PageResponse<JobResponse> list(AdminJobFilter f, Integer page, Integer size) {
        // MySQL can't do "IN ()": an id that matches nothing keeps the query valid
        Collection<UUID> ids = f.nameCompanyIds() == null || f.nameCompanyIds().isEmpty()
                ? List.of(new UUID(0, 0)) : f.nameCompanyIds();
        return PageResponse.from(jobRepository.searchForAdmin(f.status(), f.q(), ids, f.companyId(), f.cityId(),
                f.categoryId(), f.workMode(), f.jobType(), f.posted().start(), f.posted().end(),
                Paging.of(page, size)), JobResponse::from);
    }

    /** Any status except BLOCKED → BLOCKED. A live job's waiting applicants are closed politely (JobClosed). */
    @Transactional
    public JobResponse block(UUID jobId, String reason) {
        Job job = find(jobId);
        if (job.isBlocked()) {
            throw new ApiException(ErrorCode.JOB_INVALID_STATE, "This job is already blocked");
        }
        boolean wasActive = job.isActive();
        Instant now = clock.instant();
        job.block(reason.trim(), now);
        if (wasActive) {
            events.publishEvent(new JobClosed(job.getId(), job.getCompanyId(), job.getTitle()));
        }
        events.publishEvent(new JobBlocked(job.getId(), job.getCompanyId(), job.getTitle(), job.getBlockedReason()));
        return JobResponse.from(job);
    }

    /** BLOCKED → CLOSED (the company may reopen it, if its 60 days are not over). */
    @Transactional
    public JobResponse unblock(UUID jobId) {
        Job job = find(jobId);
        if (!job.isBlocked()) {
            throw new ApiException(ErrorCode.JOB_INVALID_STATE, "Only a blocked job can be unblocked");
        }
        job.unblock(clock.instant());
        return JobResponse.from(job);
    }

    // for the admin dashboard
    @Transactional(readOnly = true)
    public long countLive() {
        return jobRepository.countByStatusAndExpiresAtAfter(JobStatus.ACTIVE, clock.instant());
    }

    // dashboard: ACTIVE jobs whose 60 days end in the next 7 days
    @Transactional(readOnly = true)
    public long countExpiringWithin(Duration window) {
        Instant now = clock.instant();
        return jobRepository.countByStatusAndExpiresAtBetween(JobStatus.ACTIVE, now, now.plus(window));
    }

    /** Admin dashboard trends: jobs posted per day in [from, to); offset like "+05:30". */
    @Transactional(readOnly = true)
    public Map<LocalDate, Long> countPostedPerDay(Instant from, Instant to, String offset) {
        return DailyCount.toMap(jobRepository.countPerDay(from, to, offset));
    }

    /** One job, any status; unknown → 404. Used by the admin audit log for "before → after" details. */
    @Transactional(readOnly = true)
    public JobResponse get(UUID jobId) {
        return JobResponse.from(find(jobId));
    }

    private Job find(UUID jobId) {
        return jobRepository.findById(jobId).orElseThrow(() -> new ApiException(ErrorCode.JOB_NOT_FOUND));
    }
}
