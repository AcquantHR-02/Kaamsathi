package com.jobportal.kaamsathi.company.event;

import java.util.UUID;

/** Admin lifted the suspension: jobs show again, the team can work again. */
public record CompanyUnsuspended(UUID companyId, String companyName) {
}
