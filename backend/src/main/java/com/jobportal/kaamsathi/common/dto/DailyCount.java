package com.jobportal.kaamsathi.common.dto;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * One row of a native "GROUP BY day" query (dashboard trends): day = 'yyyy-MM-dd', already converted to the
 * asked time zone in SQL; total = rows on that day. Spring Data fills it from the column aliases day / total.
 */
public interface DailyCount {

    String getDay();
    long getTotal();

    /** Rows → day → total (days without rows are simply missing; the caller zero-fills). */
    static Map<LocalDate, Long> toMap(List<? extends DailyCount> rows) {
        Map<LocalDate, Long> map = new HashMap<>();
        rows.forEach(r -> map.put(LocalDate.parse(r.getDay()), r.getTotal()));
        return map;
    }
}
