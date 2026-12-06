package com.jobportal.kaamsathi.company.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/** Admin hands a company to one of its ACTIVE recruiters (no password: the admin decides). */
public record AdminTransferOwnershipRequest(
        @NotNull(message = "newOwnerId is required")
        UUID newOwnerId
) {
}
