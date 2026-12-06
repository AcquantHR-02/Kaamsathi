package com.jobportal.kaamsathi.job.repository;

/** One facet row: a value (category id, city id, work mode, job type) + how many live jobs have it (#27). */
public interface FacetCount {

    String getId();          // CHAR(36) / VARCHAR in native SQL → String

    long getTotal();
}
