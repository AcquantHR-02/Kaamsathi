package com.jobportal.kaamsathi.payment.repository;

import org.springframework.data.repository.query.Param;
import com.jobportal.kaamsathi.payment.entity.PaymentRequest;
import com.jobportal.kaamsathi.payment.entity.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * DB access for the `payment_requests` table. Only the payment module uses this.
 */
public interface PaymentRequestRepository extends JpaRepository<PaymentRequest, UUID> {

    // send: friendly check "already one pending?" (the DB UNIQUE rule is the real guard)
    boolean existsByCompanyIdAndStatus(UUID companyId, PaymentStatus status);

    // owner's billing history, newest first, one page at a time
    // SELECT * FROM payment_requests WHERE company_id = ? ORDER BY created_at DESC LIMIT ?, ?
    Page<PaymentRequest> findByCompanyIdOrderByCreatedAtDesc(UUID companyId, Pageable pageable);

    // admin dashboard
    long countByStatus(PaymentStatus status);

    // total of APPROVED payments (fake money, but the admin wants the number); no rows → 0
    @Query("""
            SELECT COALESCE(SUM(p.amountRupees), 0) FROM PaymentRequest p
            WHERE p.status = com.jobportal.kaamsathi.payment.entity.PaymentStatus.APPROVED""")
    long sumApprovedRupees();

    // admin approval queue: oldest waiting first (fair: first come, first served)
    List<PaymentRequest> findByStatusOrderByCreatedAtAsc(PaymentStatus status);

    // approve / reject: SELECT ... FOR UPDATE → a 2nd admin click waits, then sees APPROVED (no double approve).
    // "ForUpdate" in the name is only a label for Spring Data.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PaymentRequest> findForUpdateById(UUID id);

    // company closed → its waiting payment (at most one)
    List<PaymentRequest> findByCompanyIdAndStatus(UUID companyId, PaymentStatus status);

    // admin billing history: every filter optional (null = off), newest first. Sent in [start, end).
    // q = transaction ID contains q OR company in nameCompanyIds (name matched; never empty: dummy id added).
    // LIKE is case-insensitive here (utf8mb4_0900_ai_ci collation).
    @Query("""
            SELECT p FROM PaymentRequest p
            WHERE (:status IS NULL OR p.status = :status)
              AND (:companyId IS NULL OR p.companyId = :companyId)
              AND (:planId IS NULL OR p.planId = :planId)
              AND (:start IS NULL OR p.createdAt >= :start)
              AND (:end IS NULL OR p.createdAt < :end)
              AND (:q IS NULL OR p.transactionId LIKE CONCAT('%', :q, '%') OR p.companyId IN :nameCompanyIds)
            ORDER BY p.createdAt DESC""")
    Page<PaymentRequest> search(@Param("status") PaymentStatus status, @Param("companyId") UUID companyId,
                                @Param("planId") UUID planId, @Param("start") Instant start,
                                @Param("end") Instant end, @Param("q") String q,
                                @Param("nameCompanyIds") Collection<UUID> nameCompanyIds, Pageable pageable);

    // admin dashboard trends: payments APPROVED per day by reviewed_at (not created_at) + their rupees,
    // day in the given offset (e.g. '+05:30' = IST), [from, to). CAST: SUM gives DECIMAL in MySQL.
    @Query(value = """
            SELECT DATE_FORMAT(CONVERT_TZ(reviewed_at, '+00:00', :offset), '%Y-%m-%d') AS day,
                   COUNT(*) AS total, CAST(COALESCE(SUM(amount_rupees), 0) AS SIGNED) AS rupees
            FROM payment_requests
            WHERE status = 'APPROVED' AND reviewed_at >= :from AND reviewed_at < :to
            GROUP BY day""", nativeQuery = true)
    List<DailyRevenueCount> approvedPerDay(@Param("from") Instant from, @Param("to") Instant to,
                                           @Param("offset") String offset);
}
