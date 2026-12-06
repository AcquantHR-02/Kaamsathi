package com.jobportal.kaamsathi.job.repository;

import com.jobportal.kaamsathi.common.dto.DailyCount;
import com.jobportal.kaamsathi.job.entity.Job;
import com.jobportal.kaamsathi.job.entity.JobStatus;
import com.jobportal.kaamsathi.job.entity.JobType;
import com.jobportal.kaamsathi.job.entity.WorkMode;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * DB access for `jobs` (+ `job_skills`). Only the job module uses this.
 */
public interface JobRepository extends JpaRepository<Job, UUID> {

    // SELECT COUNT(*) FROM jobs WHERE company_id = ?   (free quota: posts used, lifetime — closed jobs count too)
    long countByCompanyId(UUID companyId);

    // admin user detail: jobs this user posted
    long countByCreatedBy(UUID userId);

    // SELECT COUNT(*) FROM jobs WHERE company_id = ? AND status = ? AND expires_at > ?
    // (paid plan: slots in use = LIVE jobs right now; a past-expiry job frees its slot even before the scheduler)
    long countByCompanyIdAndStatusAndExpiresAtAfter(UUID companyId, JobStatus status, Instant now);

    // ---- scheduler (Phase 5.3) ----

    // live jobs whose 60 days are over (index (status, expires_at)); a batch per run
    List<Job> findTop500ByStatusAndExpiresAtLessThanEqual(JobStatus status, Instant now);

    // live jobs ending soon that were not reminded yet
    List<Job> findTop500ByStatusAndExpiresAtBetweenAndExpiryRemindedAtIsNull(JobStatus status, Instant from, Instant to);

    // ACTIVE → EXPIRED in ONE atomic UPDATE: 1 = we expired it; 0 = the company closed it meanwhile
    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE Job j SET j.status = com.jobportal.kaamsathi.job.entity.JobStatus.EXPIRED, j.updatedAt = :now
            WHERE j.id = :id AND j.status = com.jobportal.kaamsathi.job.entity.JobStatus.ACTIVE
              AND j.expiresAt <= :now""")
    int expireIfDue(@Param("id") UUID id, @Param("now") Instant now);

    // reminder flag, set only once (two scheduler runs at the same moment → only one gets 1)
    @Modifying(flushAutomatically = true)
    @Query("UPDATE Job j SET j.expiryRemindedAt = :now WHERE j.id = :id AND j.expiryRemindedAt IS NULL")
    int markExpiryReminded(@Param("id") UUID id, @Param("now") Instant now);

    // ---- admin (Phase 5.5) ----


    // dashboard: live jobs right now
    long countByStatusAndExpiresAtAfter(JobStatus status, Instant now);

    // dashboard: live jobs that expire inside a window ("74 expire this week")
    long countByStatusAndExpiresAtBetween(JobStatus status, Instant from, Instant to);

    // ---- employer score copy (Phase 5.4): all jobs neutral, then each scored company's rate ----
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Job j SET j.employerReplyRate = NULL")
    int resetEmployerReplyRates();

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Job j SET j.employerReplyRate = :rate WHERE j.companyId = :companyId")
    int setEmployerReplyRate(@Param("companyId") UUID companyId, @Param("rate") Integer rate);

    // SELECT * FROM jobs WHERE id = ? AND company_id = ?   (a job of ANOTHER company is simply "not found")
    Optional<Job> findByIdAndCompanyId(UUID id, UUID companyId);

    // SELECT * FROM jobs WHERE company_id = ? ORDER BY created_at DESC   (company's own list, newest first)
    List<Job> findByCompanyIdOrderByCreatedAtDesc(UUID companyId);

    // public companies list (#26): live jobs per company in one query
    @Query("""
            SELECT j.companyId AS companyId, COUNT(j) AS total FROM Job j
            WHERE j.status = com.jobportal.kaamsathi.job.entity.JobStatus.ACTIVE
              AND j.expiresAt > :now AND j.companySuspended = FALSE
            GROUP BY j.companyId""")
    List<CompanyJobCount> countLivePerCompany(@Param("now") Instant now);

    // public job page: only a live job (ACTIVE and not past expiry)
    Optional<Job> findByIdAndStatusAndExpiresAtAfter(UUID id, JobStatus status, Instant now);

    // public job page / save: live AND company not suspended
    Optional<Job> findByIdAndStatusAndExpiresAtAfterAndCompanySuspendedFalse(UUID id, JobStatus status, Instant now);

    /*
     * Public search. NATIVE SQL because JPQL has no MATCH ... AGAINST (MySQL FULLTEXT).
     * Every filter has the form "(:x IS NULL OR ...)": a missing filter switches itself off.
     * ids / enums are passed as Strings (columns are CHAR / VARCHAR).
     * q = '' means "no keyword"; otherwise q is already in BOOLEAN MODE syntax (built in JobSearchService).
     * Sort: best keyword match first (× 0.9–1.1 by employer reply rate; new employer = 50% = ×1.0, neutral),
     * then newest DAY; inside the same day a better-replying employer first; then newest.
     * = a GENTLE boost: it never beats a clearly better keyword match or a newer day.
     * Spring adds LIMIT/OFFSET from the Pageable.
     */
    String SEARCH_WHERE = """
            FROM jobs j
            WHERE j.status = 'ACTIVE'
              AND j.expires_at > :now
              AND j.company_suspended = FALSE
              AND (:q = '' OR MATCH(j.title, j.description) AGAINST (:q IN BOOLEAN MODE))
              AND (:companyId IS NULL OR j.company_id = :companyId)
              AND (:cityId IS NULL OR j.city_id = :cityId)
              AND (:categoryId IS NULL OR j.category_id = :categoryId)
              AND (:workMode IS NULL OR j.work_mode = :workMode)
              AND (:jobType IS NULL OR j.job_type = :jobType)
              AND (:experience IS NULL OR (j.experience_min <= :experience
                   AND (j.experience_max IS NULL OR j.experience_max >= :experience)))
              AND (:salaryMin IS NULL OR j.salary_max >= :salaryMin
                   OR (j.salary_max IS NULL AND j.salary_min >= :salaryMin))
              AND (:skillId IS NULL OR EXISTS (
                   SELECT 1 FROM job_skills s WHERE s.job_id = j.id AND s.skill_id = :skillId))
            """;

    @Query(nativeQuery = true,
            value = "SELECT j.* " + SEARCH_WHERE + """
                    ORDER BY CASE WHEN :q = '' THEN 0
                                  ELSE MATCH(j.title, j.description) AGAINST (:q IN BOOLEAN MODE)
                                       * (0.9 + 0.2 * COALESCE(j.employer_reply_rate, 50) / 100) END DESC,
                             DATE(j.created_at) DESC,
                             COALESCE(j.employer_reply_rate, 50) DESC,
                             j.created_at DESC
                    """,
            countQuery = "SELECT COUNT(*) " + SEARCH_WHERE)
    Page<Job> search(@Param("q") String q,
                     @Param("companyId") String companyId,
                     @Param("cityId") String cityId,
                     @Param("categoryId") String categoryId,
                     @Param("skillId") String skillId,
                     @Param("workMode") String workMode,
                     @Param("jobType") String jobType,
                     @Param("experience") Integer experience,
                     @Param("salaryMin") Integer salaryMin,
                     @Param("now") Instant now,
                     Pageable pageable);

    // ---- home page / search filters (#27): counts of live jobs for the SAME filters as search ----

    @Query(nativeQuery = true, value = "SELECT j.category_id AS id, COUNT(*) AS total " + SEARCH_WHERE
            + " GROUP BY j.category_id ORDER BY total DESC")
    List<FacetCount> facetCategories(@Param("q") String q, @Param("companyId") String companyId,
                                @Param("cityId") String cityId, @Param("categoryId") String categoryId,
                                @Param("skillId") String skillId, @Param("workMode") String workMode,
                                @Param("jobType") String jobType, @Param("experience") Integer experience,
                                @Param("salaryMin") Integer salaryMin, @Param("now") Instant now);

    @Query(nativeQuery = true, value = "SELECT j.city_id AS id, COUNT(*) AS total " + SEARCH_WHERE
            + " AND j.city_id IS NOT NULL GROUP BY j.city_id ORDER BY total DESC")
    List<FacetCount> facetCities(@Param("q") String q, @Param("companyId") String companyId,
                                @Param("cityId") String cityId, @Param("categoryId") String categoryId,
                                @Param("skillId") String skillId, @Param("workMode") String workMode,
                                @Param("jobType") String jobType, @Param("experience") Integer experience,
                                @Param("salaryMin") Integer salaryMin, @Param("now") Instant now);

    @Query(nativeQuery = true, value = "SELECT j.work_mode AS id, COUNT(*) AS total " + SEARCH_WHERE
            + " GROUP BY j.work_mode")
    List<FacetCount> facetWorkModes(@Param("q") String q, @Param("companyId") String companyId,
                                @Param("cityId") String cityId, @Param("categoryId") String categoryId,
                                @Param("skillId") String skillId, @Param("workMode") String workMode,
                                @Param("jobType") String jobType, @Param("experience") Integer experience,
                                @Param("salaryMin") Integer salaryMin, @Param("now") Instant now);

    @Query(nativeQuery = true, value = "SELECT j.job_type AS id, COUNT(*) AS total " + SEARCH_WHERE
            + " GROUP BY j.job_type")
    List<FacetCount> facetJobTypes(@Param("q") String q, @Param("companyId") String companyId,
                                @Param("cityId") String cityId, @Param("categoryId") String categoryId,
                                @Param("skillId") String skillId, @Param("workMode") String workMode,
                                @Param("jobType") String jobType, @Param("experience") Integer experience,
                                @Param("salaryMin") Integer salaryMin, @Param("now") Instant now);

    // home page facts
    long countByStatusAndExpiresAtAfterAndCompanySuspendedFalse(JobStatus status, Instant now);

    long countByCreatedAtGreaterThanEqual(Instant since);

    // company suspended / unsuspended → hide / show ALL its jobs (status untouched)
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Job j SET j.companySuspended = :suspended WHERE j.companyId = :companyId")
    int setCompanySuspended(@Param("companyId") UUID companyId, @Param("suspended") boolean suspended);

    // company closed → its ACTIVE jobs get closed one by one (each one closes its waiting applications)
    List<Job> findByCompanyIdAndStatus(UUID companyId, JobStatus status);

    // admin "Jobs" screen: every filter optional (null = off), newest first.
    // q = title contains q OR the job belongs to one of nameCompanyIds (companies whose name matched q;
    // never empty: the service adds a dummy id). Posted in [start, end).
    @Query("""
            SELECT j FROM Job j
            WHERE (:status IS NULL OR j.status = :status)
              AND (:q IS NULL OR j.title LIKE CONCAT('%', :q, '%') OR j.companyId IN :nameCompanyIds)
              AND (:companyId IS NULL OR j.companyId = :companyId)
              AND (:cityId IS NULL OR j.cityId = :cityId)
              AND (:categoryId IS NULL OR j.categoryId = :categoryId)
              AND (:workMode IS NULL OR j.workMode = :workMode)
              AND (:jobType IS NULL OR j.jobType = :jobType)
              AND (:start IS NULL OR j.createdAt >= :start)
              AND (:end IS NULL OR j.createdAt < :end)
            ORDER BY j.createdAt DESC""")
    Page<Job> searchForAdmin(@Param("status") JobStatus status, @Param("q") String q,
                             @Param("nameCompanyIds") Collection<UUID> nameCompanyIds,
                             @Param("companyId") UUID companyId, @Param("cityId") UUID cityId,
                             @Param("categoryId") UUID categoryId, @Param("workMode") WorkMode workMode,
                             @Param("jobType") JobType jobType, @Param("start") Instant start,
                             @Param("end") Instant end, Pageable pageable);

    // admin dashboard trends: jobs created per day, day in the given offset (e.g. '+05:30' = IST), [from, to)
    @Query(value = """
            SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', :offset), '%Y-%m-%d') AS day, COUNT(*) AS total
            FROM jobs
            WHERE created_at >= :from AND created_at < :to
            GROUP BY day""", nativeQuery = true)
    List<DailyCount> countPerDay(@Param("from") Instant from, @Param("to") Instant to,
                                 @Param("offset") String offset);
}
