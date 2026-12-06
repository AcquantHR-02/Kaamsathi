package com.jobportal.kaamsathi.job.repository;

import java.util.UUID;

/** One row of "live jobs per company" (public companies list, #26). */
public interface CompanyJobCount {

    UUID getCompanyId();

    long getTotal();
}
