package com.jobportal.kaamsathi.admin.repository;

import com.jobportal.kaamsathi.admin.entity.AuditLogEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.UUID;

/** DB access for `admin_audit_log` (admin module only). */
public interface AuditLogRepository extends JpaRepository<AuditLogEntry, UUID> {

    // newest first; every filter optional (null = off). actions: never empty (service adds a dummy code);
    // anyAction = true → action filter off. Created in [start, end).
    @Query("""
            SELECT a FROM AuditLogEntry a
            WHERE (:adminId IS NULL OR a.adminId = :adminId)
              AND (:targetId IS NULL OR a.targetId = :targetId)
              AND (:targetType IS NULL OR a.targetType = :targetType)
              AND (:anyAction = TRUE OR a.action IN :actions)
              AND (:start IS NULL OR a.createdAt >= :start)
              AND (:end IS NULL OR a.createdAt < :end)
            ORDER BY a.createdAt DESC""")
    Page<AuditLogEntry> search(@Param("adminId") UUID adminId, @Param("targetId") UUID targetId,
                               @Param("targetType") String targetType, @Param("anyAction") boolean anyAction,
                               @Param("actions") Collection<String> actions, @Param("start") Instant start,
                               @Param("end") Instant end, Pageable pageable);

    // admin user detail: actions done by this admin
    long countByAdminId(UUID adminId);
}
