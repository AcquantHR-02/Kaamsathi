package com.jobportal.kaamsathi.company.controller;

import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.common.util.IstDateRange;
import com.jobportal.kaamsathi.company.dto.PlanFilter;
import com.jobportal.kaamsathi.company.dto.AdminTransferOwnershipRequest;
import com.jobportal.kaamsathi.company.dto.CompanyReasonRequest;
import com.jobportal.kaamsathi.company.dto.CompanyResponse;
import com.jobportal.kaamsathi.company.entity.CompanyStatus;
import com.jobportal.kaamsathi.company.service.CompanyService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Admin "Companies" screen: list, suspend / unsuspend (any admin), close (MAIN admin), transfer ownership.
 * ADMIN only (class-level). Every successful write lands in the audit log (AdminAuditInterceptor).
 */
@RestController
@RequestMapping("/api/admin/companies")
@PreAuthorize("hasRole('ADMIN')")
public class CompanyModerationController {

    private final CompanyService companyService;

    public CompanyModerationController(CompanyService companyService) {
        this.companyService = companyService;
    }

    /**
     * GET /api/admin/companies?status=&q=&from=&to=&plan=&page=&size= → 200 page, newest first.
     * from / to = registered in that IST date range (both inclusive); plan = ACTIVE | NONE (grace days count as ACTIVE).
     */
    @GetMapping
    public PageResponse<CompanyResponse> list(@RequestParam(required = false) CompanyStatus status,
                                              @RequestParam(required = false) String q,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                              @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                              @RequestParam(required = false) PlanFilter plan,
                                              @RequestParam(required = false) Integer page,
                                              @RequestParam(required = false) Integer size) {
        return companyService.list(status, q, IstDateRange.of(from, to), plan, page, size);
    }

    /** POST /api/admin/companies/{id}/suspend {"reason"} → 200 (SUSPENDED: jobs hidden, team read-only) */
    @PostMapping("/{id}/suspend")
    public CompanyResponse suspend(@PathVariable UUID id, @Valid @RequestBody CompanyReasonRequest request) {
        return companyService.suspend(id, request.reason());
    }

    /** POST /api/admin/companies/{id}/unsuspend → 200 (VERIFIED again) */
    @PostMapping("/{id}/unsuspend")
    public CompanyResponse unsuspend(@PathVariable UUID id) {
        return companyService.unsuspend(id);
    }

    /** POST /api/admin/companies/{id}/close {"reason"} → 200 (CLOSED, final). Main admin only → else 403. */
    @PostMapping("/{id}/close")
    public CompanyResponse close(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                 @Valid @RequestBody CompanyReasonRequest request) {
        return companyService.closeByAdmin(UUID.fromString(jwt.getSubject()), id, request.reason());
    }

    /** POST /api/admin/companies/{id}/transfer-ownership {"newOwnerId"} → 200 (new ownerId) */
    @PostMapping("/{id}/transfer-ownership")
    public CompanyResponse transferOwnership(@PathVariable UUID id,
                                            @Valid @RequestBody AdminTransferOwnershipRequest request) {
        return companyService.transferOwnershipByAdmin(id, request.newOwnerId());
    }
}
