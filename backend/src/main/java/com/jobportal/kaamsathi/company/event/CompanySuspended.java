package com.jobportal.kaamsathi.company.event;

import java.util.UUID;

/** Admin suspended a company: its jobs are hidden (not closed), the team becomes read-only. */
public record CompanySuspended(UUID companyId, String companyName, String reason) {
}
