package com.jobportal.kaamsathi.company.service;

import java.util.Set;
import java.util.UUID;

/**
 * "Which companies have a paid plan running right now (grace days included)?"
 * Owned by company, implemented by payment (SubscriptionService): payment already depends on company,
 * so company asks through this interface instead of calling payment (no dependency cycle).
 */
public interface ActivePlanCompanies {

    Set<UUID> companyIdsWithActivePlan();
}
