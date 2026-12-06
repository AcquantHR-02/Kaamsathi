package com.jobportal.kaamsathi.admin.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.jobportal.kaamsathi.common.dto.NamedRef;
import com.jobportal.kaamsathi.job.dto.JobResponse;

/**
 * Admin jobs list item: all JobResponse fields (flat, @JsonUnwrapped) + company name,
 * "New employer" tag (fewer than 10 counted applications) and how many applications the job got.
 */
public record AdminJobResponse(
        @JsonUnwrapped JobResponse job,
        NamedRef company,
        boolean newEmployer,
        long applications
) {
}
