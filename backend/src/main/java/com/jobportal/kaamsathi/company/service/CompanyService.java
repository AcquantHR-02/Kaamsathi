package com.jobportal.kaamsathi.company.service;

import org.springframework.data.domain.Page;
import com.jobportal.kaamsathi.auth.dto.UserBrief;
import com.jobportal.kaamsathi.common.util.IstDateRange;
import com.jobportal.kaamsathi.common.util.Paging;
import com.jobportal.kaamsathi.company.dto.PlanFilter;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.company.event.CompanyUnsuspended;
import com.jobportal.kaamsathi.company.event.CompanySuspended;
import com.jobportal.kaamsathi.company.event.CompanyClosed;
import org.springframework.web.multipart.MultipartFile;
import com.jobportal.kaamsathi.file.service.FileService;
import com.jobportal.kaamsathi.file.entity.FileKind;
import com.jobportal.kaamsathi.file.dto.FileResponse;
import com.jobportal.kaamsathi.file.dto.FileContent;
import com.jobportal.kaamsathi.auth.dto.UserResponse;
import com.jobportal.kaamsathi.auth.service.CompanyNameLookup;
import com.jobportal.kaamsathi.auth.service.CompanyVerificationCheck;
import com.jobportal.kaamsathi.auth.service.UserService;
import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;
import com.jobportal.kaamsathi.company.dto.CompanyResponse;
import com.jobportal.kaamsathi.company.dto.RegisterCompanyRequest;
import com.jobportal.kaamsathi.company.entity.Company;
import com.jobportal.kaamsathi.company.entity.CompanyStatus;
import com.jobportal.kaamsathi.company.dto.EmployerScore;
import com.jobportal.kaamsathi.company.dto.ResponseScore;
import com.jobportal.kaamsathi.company.event.CompanyRejected;
import com.jobportal.kaamsathi.company.event.CompanyVerified;
import com.jobportal.kaamsathi.company.event.ResponseScoresUpdated;
import com.jobportal.kaamsathi.company.repository.CompanyRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Company rules: register (owner), later verify / reject (admin).
 */
@Service
public class CompanyService implements CompanyVerificationCheck, CompanyNameLookup {

    private static final UUID NO_COMPANY = new UUID(0, 0);   // dummy id that never matches a row

    private final CompanyRepository companyRepository;
    private final UserService userService;      // auth's SERVICE, never its repository
    private final FileService fileService;      // logo bytes
    private final ApplicationEventPublisher events;
    private final ActivePlanCompanies activePlans;   // payment answers (admin filter plan=ACTIVE|NONE)
    private final Clock clock;

    public CompanyService(CompanyRepository companyRepository, UserService userService, FileService fileService,
                          ApplicationEventPublisher events, ActivePlanCompanies activePlans, Clock clock) {
        this.companyRepository = companyRepository;
        this.userService = userService;
        this.fileService = fileService;
        this.events = events;
        this.activePlans = activePlans;
        this.clock = clock;
    }

    // Owner registers their ONE company → PENDING. Company row + users.company_id in ONE transaction.
    @Transactional
    public CompanyResponse register(UUID ownerId, RegisterCompanyRequest request) {
        if (companyRepository.findByOwnerId(ownerId).isPresent()) {
            throw new ApiException(ErrorCode.COMPANY_ALREADY_EXISTS);
        }
        String gstin = clean(request.gstin());
        if (gstin != null && companyRepository.existsByGstin(gstin)) {
            throw new ApiException(ErrorCode.GSTIN_ALREADY_EXISTS);
        }

        Company company = new Company(
                UUID.randomUUID(),
                ownerId,
                request.name().trim(),
                gstin,
                clean(request.website()),
                clean(request.industry()),
                clean(request.size()),
                clean(request.location()),
                clock.instant());

        try {
            companyRepository.saveAndFlush(company);   // INSERT now, so a UNIQUE clash fails inside try
        } catch (DataIntegrityViolationException e) {
            // two requests at the same moment: the DB UNIQUE keys stop the 2nd one
            String msg = String.valueOf(e.getMostSpecificCause().getMessage());
            throw new ApiException(msg.contains("uk_companies_gstin")
                    ? ErrorCode.GSTIN_ALREADY_EXISTS
                    : ErrorCode.COMPANY_ALREADY_EXISTS);
        }

        userService.assignCompany(ownerId, company.getId());   // same transaction: both saved or neither
        return CompanyResponse.from(company);
    }

    // owner's own company (status + rejection reason). No company yet → 404.
    @Transactional(readOnly = true)
    public CompanyResponse getByOwner(UUID ownerId) {
        return companyRepository.findByOwnerId(ownerId)
                .map(CompanyResponse::from)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
    }

    // Owner edits their company (full replace). PENDING stays PENDING; REJECTED → PENDING (resubmit).
    // VERIFIED can't be edited for now (it would skip the admin review).
    @Transactional
    public CompanyResponse update(UUID ownerId, RegisterCompanyRequest request) {
        Company company = companyRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        requireNotFrozen(company);                     // SUSPENDED / CLOSED → 409
        if (company.isVerified()) {
            throw new ApiException(ErrorCode.COMPANY_ALREADY_VERIFIED);
        }
        String gstin = clean(request.gstin());
        if (gstin != null && companyRepository.existsByGstinAndIdNot(gstin, company.getId())) {
            throw new ApiException(ErrorCode.GSTIN_ALREADY_EXISTS);
        }

        company.updateDetails(
                request.name().trim(),
                gstin,
                clean(request.website()),
                clean(request.industry()),
                clean(request.size()),
                clean(request.location()),
                clock.instant());

        try {
            companyRepository.flush();   // UPDATE now, so a GSTIN race fails inside try
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(ErrorCode.GSTIN_ALREADY_EXISTS);
        }
        return CompanyResponse.from(company);
    }

    // ---- team (owner) ----

    @Transactional(readOnly = true)
    public List<UserResponse> listRecruiters(UUID ownerId) {
        return userService.listRecruiters(ownerCompanyId(ownerId));
    }

    @Transactional
    public void removeRecruiter(UUID ownerId, UUID recruiterId) {
        Company company = companyRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        requireNotFrozen(company);
        userService.removeRecruiter(company.getId(), recruiterId);
    }

    // Owner hands the company to one of its recruiters. Roles (auth) + owner_id (company) in ONE transaction.
    @Transactional
    public CompanyResponse transferOwnership(UUID ownerId, UUID newOwnerId, String password) {
        Company company = companyRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        requireNotFrozen(company);
        userService.transferOwnership(company.getId(), ownerId, password, newOwnerId);
        company.changeOwner(newOwnerId, clock.instant());
        return CompanyResponse.from(company);
    }

    // the owner's company id from the DB (not the token claim). No company → 404.
    private UUID ownerCompanyId(UUID ownerId) {
        return companyRepository.findByOwnerId(ownerId)
                .map(Company::getId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
    }

    // for auth (CompanyVerificationCheck): may this company build a team? unknown id → false
    @Override
    @Transactional(readOnly = true)
    public boolean isVerified(UUID companyId) {
        return companyRepository.findById(companyId)
                .map(Company::isVerified)
                .orElse(false);
    }

    // ---- admin review ----

    // review queue: all PENDING companies, oldest first
    @Transactional(readOnly = true)
    public List<CompanyResponse> listPending() {
        return withOwners(companyRepository.findByStatusOrderBySubmittedAtAsc(CompanyStatus.PENDING));
    }

    // PENDING → VERIFIED (company may post jobs)
    @Transactional
    public CompanyResponse verify(UUID companyId) {
        Company company = findPending(companyId);
        company.verify(clock.instant());              // dirty checking writes the UPDATE
        events.publishEvent(new CompanyVerified(company.getId(), company.getName()));   // delivered after commit
        return CompanyResponse.from(company);
    }

    // PENDING → REJECTED with a reason the owner will see
    @Transactional
    public CompanyResponse reject(UUID companyId, String reason) {
        Company company = findPending(companyId);
        company.reject(reason.trim(), clock.instant());
        events.publishEvent(new CompanyRejected(company.getId(), company.getName(), company.getRejectionReason()));
        return CompanyResponse.from(company);
    }

    // unknown id → 404; already reviewed → 409 (no double verify / reject)
    private Company findPending(UUID companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        if (!company.isPending()) {
            throw new ApiException(ErrorCode.COMPANY_NOT_PENDING);
        }
        return company;
    }

    // optional text: trim it, and treat "" / "   " as not given (null)
    private static String clean(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    // ---- for the job module ----

    // Who may post: the user's company (read from the DB via auth) must exist and be VERIFIED.
    // No company → 409 COMPANY_REQUIRED; else see requireActive. Returns the company id.
    @Transactional(readOnly = true)
    public UUID requireVerifiedCompany(UUID userId) {
        UUID companyId = userService.getCompanyId(userId);
        if (companyId == null) {
            throw new ApiException(ErrorCode.COMPANY_REQUIRED);
        }
        requireActive(companyId);       // 409 NOT_VERIFIED / SUSPENDED / CLOSED
        return companyId;
    }

    // for the job module (search results): company id → name
    @Transactional(readOnly = true)
    @Override
    public Map<UUID, String> namesByIds(Collection<UUID> ids) {
        return companyRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Company::getId, Company::getName));
    }

    /** id → logo file id for job cards (#26); companies without a logo are left out. */
    @Transactional(readOnly = true)
    public Map<UUID, UUID> logosByIds(Collection<UUID> ids) {
        Map<UUID, UUID> logos = new HashMap<>();
        companyRepository.findAllById(ids).forEach(c -> {
            if (c.getLogoFileId() != null) {
                logos.put(c.getId(), c.getLogoFileId());
            }
        });
        return logos;
    }

    // admin dashboard
    @Transactional(readOnly = true)
    public long countByStatus(CompanyStatus status) {
        return companyRepository.countByStatus(status);
    }

    // for the job module (job cards): company id → public response score badge
    @Transactional(readOnly = true)
    public Map<UUID, EmployerScore> scoresByIds(Collection<UUID> ids) {
        return companyRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Company::getId,
                        c -> EmployerScore.of(c.getResponseRate(), c.getResponseBasis())));
    }

    /**
     * For the application module's daily job: replace ALL scores at once (companies not in the list
     * become "New employer"), then tell the job module (same transaction) so search uses the new rates.
     */
    @Transactional
    public void saveResponseScores(List<ResponseScore> scores) {
        Instant now = clock.instant();
        companyRepository.resetResponseScores(now);
        for (ResponseScore s : scores) {
            companyRepository.setResponseScore(s.companyId(), s.ratePercent(), s.basis(), now);
        }
        events.publishEvent(new ResponseScoresUpdated(scores));
    }

    // ---- logo ----

    /** Owner uploads / replaces the logo (jpeg / png / webp ≤ 2 MB). Old logo file is deleted. No company → 404. */
    @Transactional
    public CompanyResponse changeLogo(UUID ownerId, MultipartFile upload) {
        Company company = companyRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        requireNotFrozen(company);
        UUID oldLogoId = company.getLogoFileId();
        FileResponse saved = fileService.upload(ownerId, FileKind.LOGO, upload);   // 400 / 413 / 415
        company.changeLogo(saved.id(), clock.instant());
        if (oldLogoId != null) {
            fileService.delete(oldLogoId);     // nobody needs an old logo
        }
        return CompanyResponse.from(company);
    }

    /** Owner removes the logo. No logo → nothing to do (still OK). */
    @Transactional
    public void removeLogo(UUID ownerId) {
        Company company = companyRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        requireNotFrozen(company);
        UUID oldLogoId = company.getLogoFileId();
        if (oldLogoId != null) {
            company.changeLogo(null, clock.instant());
            fileService.delete(oldLogoId);
        }
    }

    /** Logo image of any company (public: a logo is not secret). Unknown company → 404 COMPANY_NOT_FOUND, no logo → 404 FILE_NOT_FOUND. */
    @Transactional(readOnly = true)
    public FileContent openLogo(UUID companyId) {
        UUID logoId = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND))
                .getLogoFileId();
        if (logoId == null) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND, "This company has no logo");
        }
        return fileService.open(logoId);
    }

    // ---- status checks (suspend / close) ----

    /**
     * May this company ACT now (post, invite, edit jobs, move applicants)? Used by job / application / auth.
     * PENDING / REJECTED → 409 COMPANY_NOT_VERIFIED · SUSPENDED → 409 COMPANY_SUSPENDED "…: <reason>" ·
     * CLOSED → 409 COMPANY_CLOSED · unknown → 404. Reads stay allowed (a suspended team is read-only).
     */
    @Override
    @Transactional(readOnly = true)
    public void requireActive(UUID companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        requireNotFrozen(company);
        if (!company.isVerified()) {
            throw new ApiException(ErrorCode.COMPANY_NOT_VERIFIED);
        }
    }

    // for auth (delete rule): the owner of a CLOSED company may delete their account
    @Override
    @Transactional(readOnly = true)
    public boolean isClosed(UUID companyId) {
        return companyRepository.findById(companyId).map(Company::isClosed).orElse(false);
    }

    // SUSPENDED → 409 with the reason; CLOSED → 409. Other states pass (their own rules decide).
    private static void requireNotFrozen(Company company) {
        if (company.isSuspended()) {
            throw new ApiException(ErrorCode.COMPANY_SUSPENDED,
                    "Your company is suspended: " + company.getStatusReason());
        }
        if (company.isClosed()) {
            throw new ApiException(ErrorCode.COMPANY_CLOSED);
        }
    }

    // ---- close (owner or main admin) ----

    /** Owner closes their company (final). Password asked again → 401. Already closed → 409. */
    @Transactional
    public CompanyResponse closeByOwner(UUID ownerId, String password) {
        Company company = companyRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        userService.checkPassword(ownerId, password);
        return close(company, "Closed by the owner", false);
    }

    /** MAIN admin closes a company (final), with a reason. Other admins → 403 SUPER_ADMIN_ONLY. */
    @Transactional
    public CompanyResponse closeByAdmin(UUID adminId, UUID companyId, String reason) {
        if (!userService.isMainAdmin(adminId)) {
            throw new ApiException(ErrorCode.SUPER_ADMIN_ONLY);
        }
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        return close(company, reason.trim(), true);
    }

    // members are read BEFORE the recruiters leave (so they still get the message). Listeners run in the
    // SAME transaction (close live jobs → waiting applications, cancel the plan); the email goes after commit.
    private CompanyResponse close(Company company, String reason, boolean byAdmin) {
        if (company.isClosed()) {
            throw new ApiException(ErrorCode.COMPANY_CLOSED);
        }
        List<UUID> members = userService.companyMemberIds(company.getId());
        company.close(reason, clock.instant());
        userService.removeAllRecruiters(company.getId());
        events.publishEvent(new CompanyClosed(company.getId(), company.getName(), reason, byAdmin, members));
        return CompanyResponse.from(company);
    }

    // ---- admin: list, suspend, unsuspend, transfer ----

    /** Admin "Companies" screen: filter by status / part of the name, newest first. */
    @Transactional(readOnly = true)
    public PageResponse<CompanyResponse> list(CompanyStatus status, String q, IstDateRange registered,
                                              PlanFilter plan, Integer page, Integer size) {
        String text = (q == null || q.isBlank()) ? null : q.trim();
        Set<UUID> planIds = new HashSet<>();
        planIds.add(NO_COMPANY);                       // never empty ("IN ()" is not valid SQL)
        if (plan != null) {
            planIds.addAll(activePlans.companyIdsWithActivePlan());
        }
        Page<Company> companies = companyRepository.search(status, text, registered.start(), registered.end(),
                plan == null ? null : plan.name(), planIds, Paging.of(page, size));
        Map<UUID, UserBrief> owners = ownersOf(companies.getContent());
        return PageResponse.from(companies, c -> CompanyResponse.from(c, owners.get(c.getOwnerId())));
    }

    /** VERIFIED → SUSPENDED (jobs hidden, team read-only). Other states → 409. */
    @Transactional
    public CompanyResponse suspend(UUID companyId, String reason) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        if (!company.isVerified()) {
            throw new ApiException(ErrorCode.COMPANY_INVALID_STATE, "Only a VERIFIED company can be suspended");
        }
        company.suspend(reason.trim(), clock.instant());
        events.publishEvent(new CompanySuspended(company.getId(), company.getName(), company.getStatusReason()));
        return CompanyResponse.from(company);
    }

    /** SUSPENDED → VERIFIED (jobs show again). Other states → 409. */
    @Transactional
    public CompanyResponse unsuspend(UUID companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        if (!company.isSuspended()) {
            throw new ApiException(ErrorCode.COMPANY_INVALID_STATE, "This company is not suspended");
        }
        company.unsuspend(clock.instant());
        events.publishEvent(new CompanyUnsuspended(company.getId(), company.getName()));
        return CompanyResponse.from(company);
    }

    /**
     * Admin hands the company to one of its ACTIVE recruiters (the owner must go, the company keeps running).
     * CLOSED → 409; no owner → 409; new owner not a recruiter of this company → 404, not ACTIVE → 409.
     */
    @Transactional
    public CompanyResponse transferOwnershipByAdmin(UUID companyId, UUID newOwnerId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        if (company.isClosed()) {
            throw new ApiException(ErrorCode.COMPANY_CLOSED);
        }
        if (company.getOwnerId() == null) {
            throw new ApiException(ErrorCode.COMPANY_INVALID_STATE, "This company has no owner");
        }
        userService.transferOwnershipByAdmin(company.getId(), company.getOwnerId(), newOwnerId);
        company.changeOwner(newOwnerId, clock.instant());
        return CompanyResponse.from(company);
    }

    /** Admin company page: any status, with the owner card. Unknown → 404. */
    @Transactional(readOnly = true)
    public CompanyResponse getForAdmin(UUID companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ApiException(ErrorCode.COMPANY_NOT_FOUND));
        return withOwners(List.of(company)).get(0);
    }

    /** for the admin jobs search: ids of companies whose name contains q */
    @Transactional(readOnly = true)
    public List<UUID> idsByNameContaining(String q) {
        return companyRepository.findIdsByNameContaining(q);
    }

    // owner cards for many companies with ONE user lookup
    private List<CompanyResponse> withOwners(List<Company> companies) {
        Map<UUID, UserBrief> owners = ownersOf(companies);
        return companies.stream().map(c -> CompanyResponse.from(c, owners.get(c.getOwnerId()))).toList();
    }

    private Map<UUID, UserBrief> ownersOf(List<Company> companies) {
        return userService.briefsByIds(companies.stream().map(Company::getOwnerId)
                .filter(java.util.Objects::nonNull).distinct().toList());
    }
}
