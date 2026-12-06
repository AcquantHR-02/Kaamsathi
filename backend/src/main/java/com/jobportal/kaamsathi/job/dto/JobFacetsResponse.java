package com.jobportal.kaamsathi.job.dto;

import com.jobportal.kaamsathi.job.entity.JobType;
import com.jobportal.kaamsathi.job.entity.WorkMode;

import java.util.List;
import java.util.Map;

/**
 * Live-job counts for the search filters + home page (#27), for the SAME filters as GET /api/jobs.
 * Lists: count desc, zero counts left out. Maps: every enum value, 0 when none.
 */
public record JobFacetsResponse(
        List<FacetItem> categories,
        List<FacetItem> cities,              // name like "Pune, Maharashtra"; REMOTE jobs have no city
        Map<WorkMode, Long> workModes,
        Map<JobType, Long> jobTypes
) {
}
