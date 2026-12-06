package com.jobportal.kaamsathi.job.service;

import com.jobportal.kaamsathi.company.entity.CompanyStatus;
import com.jobportal.kaamsathi.company.service.CompanyService;
import com.jobportal.kaamsathi.job.dto.FacetItem;
import com.jobportal.kaamsathi.job.dto.JobFacetsResponse;
import com.jobportal.kaamsathi.job.dto.JobSearchFilter;
import com.jobportal.kaamsathi.job.dto.JobStatsResponse;
import com.jobportal.kaamsathi.job.entity.JobStatus;
import com.jobportal.kaamsathi.job.entity.JobType;
import com.jobportal.kaamsathi.job.entity.WorkMode;
import com.jobportal.kaamsathi.job.repository.FacetCount;
import com.jobportal.kaamsathi.job.repository.JobRepository;
import com.jobportal.kaamsathi.masterdata.service.CityService;
import com.jobportal.kaamsathi.masterdata.service.JobCategoryService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Public numbers for the home page and the search filters (#27). Read-only. */
@Service
public class JobStatsService {

    private final JobRepository jobRepository;
    private final CompanyService companyService;
    private final JobCategoryService categoryService;
    private final CityService cityService;
    private final PlatformReplyRate platformReplyRate;      // application module answers
    private final Clock clock;

    public JobStatsService(JobRepository jobRepository, CompanyService companyService,
                           JobCategoryService categoryService, CityService cityService,
                           PlatformReplyRate platformReplyRate, Clock clock) {
        this.jobRepository = jobRepository;
        this.companyService = companyService;
        this.categoryService = categoryService;
        this.cityService = cityService;
        this.platformReplyRate = platformReplyRate;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public JobStatsResponse stats() {
        Instant now = clock.instant();
        return new JobStatsResponse(
                jobRepository.countByStatusAndExpiresAtAfterAndCompanySuspendedFalse(JobStatus.ACTIVE, now),
                companyService.countByStatus(CompanyStatus.VERIFIED),
                jobRepository.countByCreatedAtGreaterThanEqual(now.minus(Duration.ofDays(7))),
                platformReplyRate.platformReplyRatePercent());
    }

    /** 4 GROUP BY queries with the search WHERE + 2 name lookups. page / size of the filter are ignored. */
    @Transactional(readOnly = true)
    public JobFacetsResponse facets(JobSearchFilter f) {
        String q = JobSearchService.toBooleanQuery(f.q());
        String companyId = str(f.companyId());
        String cityId = str(f.cityId());
        String categoryId = str(f.categoryId());
        String skillId = str(f.skillId());
        String workMode = f.workMode() == null ? null : f.workMode().name();
        String jobType = f.jobType() == null ? null : f.jobType().name();
        Instant now = clock.instant();

        List<FacetCount> categories = jobRepository.facetCategories(q, companyId, cityId, categoryId, skillId,
                workMode, jobType, f.experience(), f.salaryMin(), now);
        List<FacetCount> cities = jobRepository.facetCities(q, companyId, cityId, categoryId, skillId,
                workMode, jobType, f.experience(), f.salaryMin(), now);
        List<FacetCount> modes = jobRepository.facetWorkModes(q, companyId, cityId, categoryId, skillId,
                workMode, jobType, f.experience(), f.salaryMin(), now);
        List<FacetCount> types = jobRepository.facetJobTypes(q, companyId, cityId, categoryId, skillId,
                workMode, jobType, f.experience(), f.salaryMin(), now);

        Map<UUID, String> categoryNames = categoryService.namesByIds(ids(categories));
        Map<UUID, String> cityNames = cityService.labelsByIds(ids(cities));

        Map<WorkMode, Long> modeCounts = new EnumMap<>(WorkMode.class);
        for (WorkMode m : WorkMode.values()) {
            modeCounts.put(m, 0L);
        }
        modes.forEach(r -> modeCounts.put(WorkMode.valueOf(r.getId()), r.getTotal()));
        Map<JobType, Long> typeCounts = new EnumMap<>(JobType.class);
        for (JobType t : JobType.values()) {
            typeCounts.put(t, 0L);
        }
        types.forEach(r -> typeCounts.put(JobType.valueOf(r.getId()), r.getTotal()));

        return new JobFacetsResponse(items(categories, categoryNames), items(cities, cityNames),
                modeCounts, typeCounts);
    }

    // rows come sorted by count desc from SQL; equal counts → name A–Z so the order is stable
    private static List<FacetItem> items(List<FacetCount> rows, Map<UUID, String> names) {
        return rows.stream()
                .map(r -> {
                    UUID id = UUID.fromString(r.getId());
                    return new FacetItem(id, names.get(id), r.getTotal());
                })
                .sorted((a, b) -> a.count() != b.count() ? Long.compare(b.count(), a.count())
                        : String.CASE_INSENSITIVE_ORDER.compare(String.valueOf(a.name()), String.valueOf(b.name())))
                .toList();
    }

    private static List<UUID> ids(List<FacetCount> rows) {
        return rows.stream().map(r -> UUID.fromString(r.getId())).toList();
    }

    private static String str(UUID id) {
        return id == null ? null : id.toString();
    }
}
