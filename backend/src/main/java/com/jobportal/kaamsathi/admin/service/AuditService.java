package com.jobportal.kaamsathi.admin.service;

import com.jobportal.kaamsathi.admin.dto.AuditLogResponse;
import com.jobportal.kaamsathi.admin.entity.AuditLogEntry;
import com.jobportal.kaamsathi.admin.repository.AuditLogRepository;
import com.jobportal.kaamsathi.auth.service.UserService;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.common.util.Paging;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;
import com.jobportal.kaamsathi.common.util.IstDateRange;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * Admin audit log: write one row per successful admin action (called by AdminAuditInterceptor), read the list.
 */
@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final UserService userService;
    private final Clock clock;

    public AuditService(AuditLogRepository auditLogRepository, UserService userService, Clock clock) {
        this.auditLogRepository = auditLogRepository;
        this.userService = userService;
        this.clock = clock;
    }

    // runs after the action's own transaction finished → its own small transaction
    @Transactional
    public void record(UUID adminId, String method, String path, UUID targetId, int status,
                       String action, String targetType, String targetLabel, String details) {
        auditLogRepository.save(new AuditLogEntry(UUID.randomUUID(), adminId, method, path, targetId, status,
                action, targetType, cut(targetLabel, 255), cut(details, 500), clock.instant()));
    }

    private static String cut(String text, int max) {
        return text == null || text.length() <= max ? text : text.substring(0, max - 1) + "…";
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> list(UUID adminId, UUID targetId, String targetType, String actions,
                                               IstDateRange created, Integer page, Integer size) {
        String type = null;
        if (targetType != null && !targetType.isBlank()) {
            type = targetType.trim().toUpperCase(Locale.ROOT);
            if (!AuditActions.TARGET_TYPES.contains(type)) {
                throw new ApiException(ErrorCode.VALIDATION_FAILED,
                        "targetType: must be one of " + String.join(", ", AuditActions.TARGET_TYPES));
            }
        }
        // "COMPANY_VERIFIED, job_blocked" → [COMPANY_VERIFIED, JOB_BLOCKED]; unknown codes simply match nothing
        List<String> codes = actions == null ? List.of() : Arrays.stream(actions.split(","))
                .map(a -> a.trim().toUpperCase(Locale.ROOT)).filter(a -> !a.isEmpty()).distinct().toList();
        List<String> actionList = new ArrayList<>(codes);
        actionList.add("-");                                     // never empty ("IN ()" is not valid SQL)
        Page<AuditLogEntry> rows = auditLogRepository.search(adminId, targetId, type, codes.isEmpty(), actionList,
                created.start(), created.end(), Paging.of(page, size));
        Map<UUID, String> emails = userService.emailsByIds(
                rows.getContent().stream().map(AuditLogEntry::getAdminId).filter(Objects::nonNull).distinct().toList());
        return PageResponse.from(rows, e -> AuditLogResponse.from(e,
                e.getAdminId() == null ? null : emails.get(e.getAdminId())));
    }

    // admin user detail
    @Transactional(readOnly = true)
    public long countByAdmin(UUID adminId) {
        return auditLogRepository.countByAdminId(adminId);
    }
}
