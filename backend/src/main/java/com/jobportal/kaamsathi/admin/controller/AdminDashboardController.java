package com.jobportal.kaamsathi.admin.controller;

import com.jobportal.kaamsathi.admin.dto.AuditLogResponse;
import com.jobportal.kaamsathi.admin.dto.DashboardResponse;
import com.jobportal.kaamsathi.admin.dto.DashboardTrendsResponse;
import com.jobportal.kaamsathi.admin.service.AuditService;
import com.jobportal.kaamsathi.admin.service.DashboardService;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jobportal.kaamsathi.common.util.IstDateRange;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDate;
import java.util.UUID;

/**
 * Admin home: dashboard numbers + audit log. ADMIN only. (Reads only → never written to the audit log.)
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminDashboardController {

    private final DashboardService dashboardService;
    private final AuditService auditService;

    public AdminDashboardController(DashboardService dashboardService, AuditService auditService) {
        this.dashboardService = dashboardService;
        this.auditService = auditService;
    }

    /** GET /api/admin/dashboard */
    @GetMapping("/dashboard")
    public DashboardResponse dashboard() {
        return dashboardService.build();
    }

    /** GET /api/admin/dashboard/trends?days=7|30|90 (default 30) → one point per IST day, oldest first */
    @GetMapping("/dashboard/trends")
    public DashboardTrendsResponse trends(@RequestParam(defaultValue = "30") int days) {
        return dashboardService.trends(days);
    }

    /**
     * GET /api/admin/audit-log?adminId=&targetId=&targetType=&action=&from=&to=&page=&size= → newest first.
     * action = comma list of codes (COMPANY_VERIFIED,JOB_BLOCKED); from / to = IST dates, both inclusive.
     */
    @GetMapping("/audit-log")
    public PageResponse<AuditLogResponse> auditLog(@RequestParam(required = false) UUID adminId,
                                                   @RequestParam(required = false) UUID targetId,
                                                   @RequestParam(required = false) String targetType,
                                                   @RequestParam(required = false) String action,
                                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                   @RequestParam(required = false) Integer page,
                                                   @RequestParam(required = false) Integer size) {
        return auditService.list(adminId, targetId, targetType, action, IstDateRange.of(from, to), page, size);
    }
}
