package com.jobportal.kaamsathi.auth.repository;

import com.jobportal.kaamsathi.common.dto.DailyCount;

/** Row of UserRepository.countSignupsPerDay: accounts of one role created on one day. */
public interface DailySignupCount extends DailyCount {

    String getRole();
}
