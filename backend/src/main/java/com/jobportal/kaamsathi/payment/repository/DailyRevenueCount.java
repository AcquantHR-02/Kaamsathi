package com.jobportal.kaamsathi.payment.repository;

import com.jobportal.kaamsathi.common.dto.DailyCount;

/** Row of PaymentRequestRepository.approvedPerDay: payments approved on one day (total) + their rupees. */
public interface DailyRevenueCount extends DailyCount {

    long getRupees();
}
