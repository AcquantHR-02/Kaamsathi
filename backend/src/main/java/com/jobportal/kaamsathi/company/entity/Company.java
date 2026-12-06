package com.jobportal.kaamsathi.company.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

/**
 * One company = one row of the `companies` table (made by V5__create_companies.sql).
 */
@Entity
@Table(name = "companies")
public class Company {

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(length = 36)
    private UUID id;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "owner_id", length = 36)
    private UUID ownerId;                 // plain id (users belong to auth); null = owner deleted after CLOSE

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 15)
    private String gstin;

    @Column(length = 255)
    private String website;

    @Column(length = 100)
    private String industry;

    @Column(length = 20)
    private String size;

    @Column(length = 150)
    private String location;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CompanyStatus status;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;       // only when REJECTED

    @Column(name = "status_reason", length = 500)
    private String statusReason;          // why SUSPENDED / CLOSED

    @Column(name = "closed_at")
    private Instant closedAt;             // when CLOSED

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;          // last time sent for review (register / resubmit)

    @Column(nullable = false)
    private boolean resubmitted;          // last submit came after a rejection

    @Column(name = "verified_at")
    private Instant verifiedAt;           // when the admin verified it

    // employer response score (V22). Written by CompanyRepository bulk UPDATEs (daily job), read here.
    @JdbcTypeCode(SqlTypes.TINYINT)
    @Column(name = "response_rate")
    private Integer responseRate;         // 0–100, null = "New employer"

    @Column(name = "response_basis", nullable = false)
    private int responseBasis;            // applications counted

    @Column(name = "response_score_at")
    private Instant responseScoreAt;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "logo_file_id", length = 36)
    private UUID logoFileId;              // null = no logo (frontend shows initials)

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Company() {
    }

    // a NEW company always starts PENDING (admin must review it)
    public Company(UUID id, UUID ownerId, String name, String gstin, String website,
                   String industry, String size, String location, Instant now) {
        this.id = id;
        this.ownerId = ownerId;
        this.name = name;
        this.gstin = gstin;
        this.website = website;
        this.industry = industry;
        this.size = size;
        this.location = location;
        this.status = CompanyStatus.PENDING;
        this.rejectionReason = null;
        this.submittedAt = now;
        this.resubmitted = false;
        this.createdAt = now;
        this.updatedAt = now;
    }

    // ---- behaviour: the review rule lives with the data it changes ----

    public boolean isPending() {
        return status == CompanyStatus.PENDING;
    }

    // owner uploads / removes the logo (null = removed). Doesn't change the status: a logo needs no review.
    public void changeLogo(UUID fileId, Instant now) {
        logoFileId = fileId;
        updatedAt = now;
    }

    // admin approves → VERIFIED, old reason cleared
    public void verify(Instant now) {
        status = CompanyStatus.VERIFIED;
        rejectionReason = null;
        verifiedAt = now;
        updatedAt = now;
    }

    // admin rejects → REJECTED + reason the owner will see
    public void reject(String reason, Instant now) {
        status = CompanyStatus.REJECTED;
        rejectionReason = reason;
        updatedAt = now;
    }

    public boolean isVerified() {
        return status == CompanyStatus.VERIFIED;
    }

    public boolean isSuspended() {
        return status == CompanyStatus.SUSPENDED;
    }

    public boolean isClosed() {
        return status == CompanyStatus.CLOSED;
    }

    // admin: VERIFIED → SUSPENDED (who may call it is checked in the service)
    public void suspend(String reason, Instant now) {
        status = CompanyStatus.SUSPENDED;
        statusReason = reason;
        updatedAt = now;
    }

    // admin: SUSPENDED → VERIFIED, reason cleared
    public void unsuspend(Instant now) {
        status = CompanyStatus.VERIFIED;
        statusReason = null;
        updatedAt = now;
    }

    // owner / main admin: → CLOSED (final)
    public void close(String reason, Instant now) {
        status = CompanyStatus.CLOSED;
        statusReason = reason;
        closedAt = now;
        updatedAt = now;
    }

    // owner fixes the details. A REJECTED company goes back to PENDING (resubmit) and the old reason is cleared.
    public void updateDetails(String name, String gstin, String website, String industry,
                              String size, String location, Instant now) {
        this.name = name;
        this.gstin = gstin;
        this.website = website;
        this.industry = industry;
        this.size = size;
        this.location = location;
        if (status == CompanyStatus.REJECTED) {
            status = CompanyStatus.PENDING;
            rejectionReason = null;
            submittedAt = now;             // back in the queue
            resubmitted = true;
        }
        updatedAt = now;
    }

    // ownership transfer: the company now belongs to another user
    public void changeOwner(UUID newOwnerId, Instant now) {
        this.ownerId = newOwnerId;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getOwnerId() { return ownerId; }
    public String getName() { return name; }
    public String getGstin() { return gstin; }
    public String getWebsite() { return website; }
    public String getIndustry() { return industry; }
    public String getSize() { return size; }
    public String getLocation() { return location; }
    public CompanyStatus getStatus() { return status; }
    public String getRejectionReason() { return rejectionReason; }
    public String getStatusReason() { return statusReason; }
    public Instant getClosedAt() { return closedAt; }
    public Instant getSubmittedAt() { return submittedAt; }
    public boolean isResubmitted() { return resubmitted; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public Integer getResponseRate() { return responseRate; }
    public int getResponseBasis() { return responseBasis; }
    public Instant getResponseScoreAt() { return responseScoreAt; }
    public UUID getLogoFileId() { return logoFileId; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
