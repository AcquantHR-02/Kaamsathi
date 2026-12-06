package com.jobportal.kaamsathi.auth.repository;

import com.jobportal.kaamsathi.auth.entity.User;
import com.jobportal.kaamsathi.auth.entity.UserStatus;
import com.jobportal.kaamsathi.common.security.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * DB access for the `users` table. Only the auth module uses this;
 * other modules go through auth's service/ layer.
 * Spring Data writes the code for us at startup (from the method names).
 */
public interface UserRepository extends JpaRepository<User, UUID> {

    // SELECT * FROM users WHERE email = ?   (login)
    Optional<User> findByEmail(String email);

    // SELECT 1 FROM users WHERE email = ? LIMIT 1   (signup: is the email taken?)
    boolean existsByEmail(String email);

    // SELECT * FROM users WHERE company_id = ? AND role = ? ORDER BY created_at   (team list)
    List<User> findByCompanyIdAndRoleOrderByCreatedAtAsc(UUID companyId, Role role);

    // admin dashboard
    long countByRole(Role role);

    long countByStatus(UserStatus status);

    // dashboard: new accounts since a time ("+312 this week")
    long countByCreatedAtGreaterThanEqual(Instant since);

    // whole team of a company (owner + recruiters): SELECT * FROM users WHERE company_id = ?
    List<User> findByCompanyId(UUID companyId);

    // seats used by real recruiters: SELECT COUNT(*) FROM users WHERE company_id = ? AND role = ?
    long countByCompanyIdAndRole(UUID companyId, Role role);

    // SELECT * FROM users WHERE role = ? ORDER BY created_at   (admin list: oldest = first admin on top)
    List<User> findByRoleOrderByCreatedAtAsc(Role role);

    // admin "Users" screen: every filter optional (null = off); q = part of the email;
    // excludeId = leave this user out (the calling admin). Newest first.
    @Query("""
            SELECT u FROM User u
            WHERE (:role IS NULL OR u.role = :role)
              AND (:status IS NULL OR u.status = :status)
              AND (:q IS NULL OR u.email LIKE CONCAT('%', :q, '%') OR u.fullName LIKE CONCAT('%', :q, '%'))
              AND (:excludeId IS NULL OR u.id <> :excludeId)
              AND (:start IS NULL OR u.createdAt >= :start)
              AND (:end IS NULL OR u.createdAt < :end)
            ORDER BY u.createdAt DESC
            """)
    Page<User> search(@Param("role") Role role, @Param("status") UserStatus status,
                      @Param("q") String q, @Param("excludeId") UUID excludeId,
                      @Param("start") Instant start, @Param("end") Instant end, Pageable pageable);

    // admin dashboard trends: non-admin accounts created per day and role, day in the given offset, [from, to).
    // Suspended accounts count (they still exist); hard-deleted ones are gone and can't.
    @Query(value = """
            SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', :offset), '%Y-%m-%d') AS day, role,
                   COUNT(*) AS total
            FROM users
            WHERE created_at >= :from AND created_at < :to AND role <> 'ADMIN'
            GROUP BY day, role""", nativeQuery = true)
    List<DailySignupCount> countSignupsPerDay(@Param("from") Instant from, @Param("to") Instant to,
                                              @Param("offset") String offset);
}
