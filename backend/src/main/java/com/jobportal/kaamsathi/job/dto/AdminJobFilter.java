package com.jobportal.kaamsathi.job.dto;

import com.jobportal.kaamsathi.common.util.IstDateRange;
import com.jobportal.kaamsathi.job.entity.JobStatus;
import com.jobportal.kaamsathi.job.entity.JobType;
import com.jobportal.kaamsathi.job.entity.WorkMode;

import java.util.Collection;
import java.util.UUID;

/**
 * Admin "Jobs" screen filters, all optional (null = off), combined with AND.
 * q matches the title, or the company name (nameCompanyIds = companies whose name contains q).
 */
public record AdminJobFilter(JobStatus status, String q, Collection<UUID> nameCompanyIds, UUID companyId,
                             UUID cityId, UUID categoryId, WorkMode workMode, JobType jobType,
                             IstDateRange posted) {
}
