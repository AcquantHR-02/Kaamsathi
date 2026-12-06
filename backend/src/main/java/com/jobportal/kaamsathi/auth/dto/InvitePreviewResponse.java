package com.jobportal.kaamsathi.auth.dto;

import java.time.Instant;

/**
 * Accept-invite page, BEFORE the recruiter types a password: "owner@x.com invited you to TechNova Labs".
 * existingAccount = true → a recruiter who left another company: page asks only for the CURRENT password.
 */
public record InvitePreviewResponse(
        String email,           // the invited email
        String companyName,
        String invitedBy,       // inviter's email; null if that account was deleted
        Instant expiresAt,
        boolean existingAccount
) {
}
