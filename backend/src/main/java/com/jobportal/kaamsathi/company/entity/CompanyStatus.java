package com.jobportal.kaamsathi.company.entity;

/**
 * Company state. PENDING -> VERIFIED (can post jobs) or REJECTED (with a reason).
 * VERIFIED -> SUSPENDED (admin, undoable: jobs hidden, team read-only) -> VERIFIED again.
 * Any state except CLOSED -> CLOSED (owner or main admin; final: jobs closed, team removed). Never deleted.
 */
public enum CompanyStatus {
    PENDING,
    VERIFIED,
    REJECTED,
    SUSPENDED,
    CLOSED
}
