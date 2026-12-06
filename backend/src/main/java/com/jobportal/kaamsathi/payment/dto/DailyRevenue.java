package com.jobportal.kaamsathi.payment.dto;

/** One day of approved payments, for the admin dashboard trends: how many, and their whole rupees. */
public record DailyRevenue(long approved, long rupees) {
}
