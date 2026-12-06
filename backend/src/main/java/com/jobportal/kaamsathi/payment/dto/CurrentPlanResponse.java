package com.jobportal.kaamsathi.payment.dto;

import java.time.Instant;
import java.util.UUID;

/** Admin company page: the plan running now (grace period included). */
public record CurrentPlanResponse(UUID planId, String name, Instant endsAt, boolean inGracePeriod) {
}
