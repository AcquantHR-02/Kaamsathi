package com.jobportal.kaamsathi.job.dto;

import java.util.UUID;

/** "Pune, Maharashtra (124)": one category / city with its number of live jobs (#27). */
public record FacetItem(UUID id, String name, long count) {
}
