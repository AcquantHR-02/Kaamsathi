package com.jobportal.kaamsathi.auth.entity;

import com.jobportal.kaamsathi.common.security.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * One account = one row of the `users` table (made by V1__create_users.sql).
 * Hibernate copies data between this object and the row.
 */
@Entity
@Table(name = "users")
public class User {

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)          // store the UUID as text CHAR(36), not binary
    @Column(length = 36)
    private UUID id;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(name = "full_name", length = 100)
    private String fullName;              // shown everywhere; null only for old accounts that never set it

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)          // save "SEEKER", not 0
    @Column(nullable = false, length = 20)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserStatus status;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "company_id", length = 36)
    private UUID companyId;               // null for seekers and admins

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "photo_file_id", length = 36)
    private UUID photoFileId;             // profile picture (files row); null = no photo

    @Column(name = "failed_login_count", nullable = false)
    private int failedLoginCount;

    @Column(name = "locked_until")
    private Instant lockedUntil;          // null = not locked

    @Column(name = "consent_at")
    private Instant consentAt;            // null only for the seeded admin

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    // Hibernate needs an empty constructor to build objects from rows. Not for our code.
    protected User() {
    }

    // Our code uses this to make a NEW account. `now` comes from the injected Clock.
    public User(UUID id, String email, String fullName, String passwordHash, Role role, UserStatus status,
                UUID companyId, Instant consentAt, Instant now) {
        this.id = id;
        this.email = email;
        this.fullName = fullName;
        this.passwordHash = passwordHash;
        this.role = role;
        this.status = status;
        this.companyId = companyId;
        this.failedLoginCount = 0;
        this.lockedUntil = null;
        this.consentAt = consentAt;
        this.createdAt = now;
        this.updatedAt = now;
    }

    // ---- behaviour: the login-lockout rule lives with the data it changes ----

    // locked = a lock time is set and it is still in the future
    public boolean isLocked(Instant now) {
        return lockedUntil != null && now.isBefore(lockedUntil);
    }

    // wrong password: count it; at maxAttempts lock the account and start counting again from 0
    public void recordFailedLogin(Instant now, int maxAttempts, Duration lockDuration) {
        failedLoginCount++;
        if (failedLoginCount >= maxAttempts) {
            lockedUntil = now.plus(lockDuration);
            failedLoginCount = 0;
        }
        updatedAt = now;
    }

    // right password: clear old failures (no change = no DB UPDATE)
    public void recordSuccessfulLogin(Instant now) {
        if (failedLoginCount == 0 && lockedUntil == null) {
            return;
        }
        failedLoginCount = 0;
        lockedUntil = null;
        updatedAt = now;
    }

    // email verified: UNVERIFIED → ACTIVE. Only from UNVERIFIED, so a SUSPENDED user stays suspended.
    public void activate(Instant now) {
        if (status == UserStatus.UNVERIFIED) {
            status = UserStatus.ACTIVE;
            updatedAt = now;
        }
    }

    // new password (reset link or change): new hash + old lockout cleared
    public void changePassword(String newPasswordHash, Instant now) {
        this.passwordHash = newPasswordHash;
        this.failedLoginCount = 0;
        this.lockedUntil = null;
        this.updatedAt = now;
    }

    // admin blocks the account (login + refresh stop working)
    public void suspend(Instant now) {
        if (status != UserStatus.SUSPENDED) {
            status = UserStatus.SUSPENDED;
            updatedAt = now;
        }
    }

    // admin lifts the block → ACTIVE
    public void unsuspend(Instant now) {
        if (status == UserStatus.SUSPENDED) {
            status = UserStatus.ACTIVE;
            updatedAt = now;
        }
    }

    // owner registered a company (or recruiter joins one) → link the account to it
    public void assignCompany(UUID companyId, Instant now) {
        this.companyId = companyId;
        this.updatedAt = now;
    }

    // owner removed this recruiter from the team: account stays, company link goes
    public void leaveCompany(Instant now) {
        this.companyId = null;
        this.updatedAt = now;
    }

    // ownership transfer: owner ↔ recruiter swap roles
    public void changeRole(Role newRole, Instant now) {
        this.role = newRole;
        this.updatedAt = now;
    }

    // new / removed profile picture (null = remove). Deleting the OLD file is the service's job.
    public void changePhoto(UUID newPhotoFileId, Instant now) {
        this.photoFileId = newPhotoFileId;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public UserStatus getStatus() { return status; }
    public UUID getCompanyId() { return companyId; }
    public UUID getPhotoFileId() { return photoFileId; }
    public int getFailedLoginCount() { return failedLoginCount; }
    public Instant getLockedUntil() { return lockedUntil; }
    public Instant getConsentAt() { return consentAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    // the user (or the seeker profile save) changes the display name
    public void rename(String fullName, Instant now) {
        this.fullName = fullName;
        this.updatedAt = now;
    }
}
