package com.jobportal.kaamsathi.company.service;

import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;
import com.jobportal.kaamsathi.common.util.Paging;
import com.jobportal.kaamsathi.company.dto.PublicCompanyResponse;
import com.jobportal.kaamsathi.company.entity.Company;
import com.jobportal.kaamsathi.company.repository.CompanyRepository;
import com.jobportal.kaamsathi.masterdata.service.IndustryService;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Public company page + public companies list. A SEPARATE service on purpose: it needs LiveJobCounter
 * (= JobService), and JobService needs CompanyService. Putting this in CompanyService would make a bean cycle.
 */
@Service
public class CompanyProfileService {

    private final CompanyRepository companyRepository;
    private final LiveJobCounter liveJobCounter;
    private final IndustryService industryService;

    public CompanyProfileService(CompanyRepository companyRepository, LiveJobCounter liveJobCounter,
                                 IndustryService industryService) {
        this.companyRepository = companyRepository;
        this.liveJobCounter = liveJobCounter;
        this.industryService = industryService;
    }

    /** VERIFIED company → profile. Unknown / PENDING / REJECTED → the same 404 (don't reveal it exists). */
    @Transactional(readOnly = true)
    public PublicCompanyResponse getPublic(UUID companyId) {
        Company company = companyRepository.findById(companyId)
                .filter(Company::isVerified)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        return PublicCompanyResponse.from(company, liveJobCounter.countLiveJobs(companyId));
    }

    /**
     * Public companies list (#26): VERIFIED only, most live jobs first, then name A–Z.
     * q = part of the name; industryId = masterdata industry (companies store the industry NAME as text,
     * so the id is turned into its name; unknown id → empty page).
     * Sorted in memory: the live-job counts live in the job module (one GROUP BY), and the number of verified
     * companies is small. If it grows to many thousands, store live_jobs on companies instead.
     */
    @Transactional(readOnly = true)
    public PageResponse<PublicCompanyResponse> listPublic(String q, UUID industryId, Integer page, Integer size) {
        Pageable paging = Paging.of(page, size);
        String text = (q == null || q.isBlank()) ? null : q.trim();
        String industry = null;
        if (industryId != null) {
            industry = industryService.namesByIds(List.of(industryId)).get(industryId);
            if (industry == null) {
                return new PageResponse<>(List.of(), paging.getPageNumber(), paging.getPageSize(), 0, 0);
            }
        }
        Map<UUID, Long> live = liveJobCounter.liveJobsPerCompany();
        List<PublicCompanyResponse> all = companyRepository.findPublic(text, industry).stream()
                .map(c -> PublicCompanyResponse.from(c, live.getOrDefault(c.getId(), 0L)))
                .sorted(Comparator.comparingLong(PublicCompanyResponse::liveJobs).reversed()
                        .thenComparing(PublicCompanyResponse::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
        int from = (int) Math.min((long) paging.getPageNumber() * paging.getPageSize(), all.size());
        int to = Math.min(from + paging.getPageSize(), all.size());
        int totalPages = (all.size() + paging.getPageSize() - 1) / paging.getPageSize();
        return new PageResponse<>(all.subList(from, to), paging.getPageNumber(), paging.getPageSize(),
                all.size(), totalPages);
    }
}
