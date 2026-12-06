package com.jobportal.kaamsathi.company.dto;

import jakarta.validation.constraints.NotBlank;

/** Owner closes the company: password asked again (closing is final). */
public record CloseCompanyRequest(
        @NotBlank(message = "password is required")
        String password
) {
}
