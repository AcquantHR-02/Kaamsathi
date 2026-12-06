package com.jobportal.kaamsathi.admin.controller;

import com.jobportal.kaamsathi.admin.dto.AdminCompanyDetailResponse;
import com.jobportal.kaamsathi.admin.dto.AdminJobResponse;
import com.jobportal.kaamsathi.admin.service.AdminCompanyService;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.common.util.IstDateRange;
import com.jobportal.kaamsathi.job.dto.AdminJobFilter;
import com.jobportal.kaamsathi.job.entity.JobStatus;
import com.jobportal.kaamsathi.job.entity.JobType;
import com.jobportal.kaamsathi.job.entity.WorkMode;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.UUID;

/** Admin read screens that combine several modules. ADMIN only. */
@RestController
@PreAuthorize("hasRole('ADMIN')")
public class AdminCompanyController {

    private final AdminCompanyService adminCompanyService;

    public AdminCompanyController(AdminCompanyService adminCompanyService) {
        this.adminCompanyService = adminCompanyService;
    }

    /** GET /api/admin/companies/{id} → 200 company (any status) + team + plan + numbers */
    @GetMapping("/api/admin/companies/{id}")
    public AdminCompanyDetailResponse company(@PathVariable UUID id) {
        return adminCompanyService.companyDetail(id);
    }

    /**
     * GET /api/admin/jobs?status=&q=&companyId=&cityId=&categoryId=&workMode=&jobType=&from=&to=&page=&size=
     * → 200 page, newest first, with company name + counts. All filters optional (AND);
     * from / to = posted in that IST date range (both inclusive).
     */
    @GetMapping("/api/admin/jobs")
    public PageResponse<AdminJobResponse> jobs(@RequestParam(required = false) JobStatus status,
                                               @RequestParam(required = false) String q,
                                               @RequestParam(required = false) UUID companyId,
                                               @RequestParam(required = false) UUID cityId,
                                               @RequestParam(required = false) UUID categoryId,
                                               @RequestParam(required = false) WorkMode workMode,
                                               @RequestParam(required = false) JobType jobType,
                                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                               @RequestParam(required = false) Integer page,
                                               @RequestParam(required = false) Integer size) {
        return adminCompanyService.jobs(new AdminJobFilter(status, q, null, companyId, cityId, categoryId,
                workMode, jobType, IstDateRange.of(from, to)), page, size);
    }
}
