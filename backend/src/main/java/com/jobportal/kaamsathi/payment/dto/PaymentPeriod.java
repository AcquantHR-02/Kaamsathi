package com.jobportal.kaamsathi.payment.dto;

import java.time.Instant;

/** A plan period on a payment row: start + end (UTC). */
public record PaymentPeriod(Instant startsAt, Instant endsAt) {
}
