package com.jobportal.kaamsathi.company.dto;

import com.jobportal.kaamsathi.auth.dto.UserBrief;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.jobportal.kaamsathi.company.entity.Company;
import com.jobportal.kaamsathi.company.entity.CompanyStatus;

import java.time.Instant;
import java.util.UUID;

/**
 * What we send back about a company (to its owner and to the admin).
 */
public record CompanyResponse(
        UUID id,
        UUID ownerId,
        String name,
        String gstin,
        String website,
        String industry,
        String size,
        String location,
        UUID logoFileId,          // null = no logo; image at GET /api/companies/{id}/logo
        CompanyStatus status,
        String rejectionReason,   // null unless REJECTED
        String statusReason,      // why SUSPENDED / CLOSED
        Instant closedAt,         // when CLOSED
        Instant submittedAt,      // last sent for review
        boolean resubmitted,      // last submit came after a rejection
        Instant verifiedAt,       // when verified (null = never)
        EmployerScore responseScore,
        Instant createdAt,
        @JsonInclude(JsonInclude.Include.NON_NULL)
        UserBrief owner           // ADMIN replies only (queue, list, detail); left out elsewhere
) {

    // entity → DTO (called inside the service, so the entity never leaves it)
    public static CompanyResponse from(Company c) {
        return from(c, null);
    }

    public static CompanyResponse from(Company c, UserBrief owner) {
        return new CompanyResponse(
                c.getId(),
                c.getOwnerId(),
                c.getName(),
                c.getGstin(),
                c.getWebsite(),
                c.getIndustry(),
                c.getSize(),
                c.getLocation(),
                c.getLogoFileId(),
                c.getStatus(),
                c.getRejectionReason(),
                c.getStatusReason(),
                c.getClosedAt(),
                c.getSubmittedAt(),
                c.isResubmitted(),
                c.getVerifiedAt(),
                EmployerScore.of(c.getResponseRate(), c.getResponseBasis()),
                c.getCreatedAt(),
                owner);
    }
}
