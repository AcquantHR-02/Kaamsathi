package com.jobportal.kaamsathi.auth.service;

import java.util.UUID;

/**
 * What auth needs to know about a company, without depending on the company module.
 * Auth OWNS this interface; the company module IMPLEMENTS it (CompanyService).
 * So the arrow stays one way: company → auth (dependency inversion).
 */
public interface CompanyVerificationCheck {

    /** true only if the company exists and an admin has VERIFIED it */
    boolean isVerified(UUID companyId);

    /** May this company act right now (post, invite, manage)? PENDING / REJECTED → 409 COMPANY_NOT_VERIFIED,
     *  SUSPENDED → 409 COMPANY_SUSPENDED (with the reason), CLOSED → 409 COMPANY_CLOSED, unknown → 404. */
    void requireActive(UUID companyId);

    /** true if the company is CLOSED (its owner may then delete their account) */
    boolean isClosed(UUID companyId);
}
