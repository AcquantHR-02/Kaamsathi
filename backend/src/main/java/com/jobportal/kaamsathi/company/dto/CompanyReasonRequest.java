package com.jobportal.kaamsathi.company.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Admin suspends / closes a company. The team sees this reason, so it is required. */
public record CompanyReasonRequest(
        @NotBlank(message = "reason is required")
        @Size(max = 500, message = "reason must be at most 500 characters")
        String reason
) {
}
