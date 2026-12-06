package com.jobportal.kaamsathi.application.repository;

import java.util.UUID;

/** Projection: one row of "applications per job" (admin jobs list). */
public interface JobApplicationCount {
    UUID getJobId();

    long getTotal();
}
