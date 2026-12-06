package com.jobportal.kaamsathi.common.util;

import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * Optional "from / to" filter of the admin lists: IST calendar dates, both ends inclusive,
 * turned into UTC instants [from 00:00 IST, to+1 00:00 IST) because the DB stores UTC.
 * A missing end stays null (= no limit on that side).
 */
public record IstDateRange(Instant start, Instant end) {

    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    public static final IstDateRange NONE = new IstDateRange(null, null);

    /** from > to → 400 VALIDATION_FAILED. */
    public static IstDateRange of(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "from: must be on or before to");
        }
        return new IstDateRange(
                from == null ? null : from.atStartOfDay(IST).toInstant(),
                to == null ? null : to.plusDays(1).atStartOfDay(IST).toInstant());
    }
}
