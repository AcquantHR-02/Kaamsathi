package com.jobportal.kaamsathi.job.service;

/**
 * Home page fact "X% of applications get an answer" (#27). Owned by job, IMPLEMENTED by application
 * (ResponseScoreService): application already depends on job, so job asks through this interface (no cycle).
 */
public interface PlatformReplyRate {

    /** % of the last 90 days' applications answered within 4 days, all companies together; null = none counted */
    Integer platformReplyRatePercent();
}
