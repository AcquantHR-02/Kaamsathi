package com.jobportal.kaamsathi.common.ratelimit;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.http.HttpMethod;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;
import java.util.List;

/**
 * app.rate-limit in application.yml: on/off switch + one rule per protected endpoint.
 * Example rule: login = POST /api/auth/login, 10 calls per 1 minute per IP address.
 */
@ConfigurationProperties("app.rate-limit")
@Validated
public record RateLimitProperties(
        boolean enabled,
        @NotNull @Valid List<Rule> rules
) {

    /** Who one bucket belongs to: the caller's IP address, or the signed-in user (JWT sub). */
    public enum KeyBy { IP, USER }

    public record Rule(
            @NotBlank String name,          // shows in logs, also part of the bucket key
            @NotNull HttpMethod method,
            @NotBlank String path,          // Spring path pattern, e.g. /api/jobs/{jobId}/apply
            @Min(1) int limit,              // calls allowed ...
            @NotNull Duration window,       // ... per this much time (refilled smoothly)
            @NotNull KeyBy key
    ) {
    }
}
