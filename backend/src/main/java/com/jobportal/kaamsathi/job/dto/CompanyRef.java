package com.jobportal.kaamsathi.job.dto;

import java.util.UUID;

/**
 * Company on a job card: {id, name} like NamedRef + the logo (#26). logoFileId null = no logo (show initials);
 * image at GET /api/companies/{id}/logo.
 */
public record CompanyRef(UUID id, String name, UUID logoFileId) {
}
