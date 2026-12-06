package com.jobportal.kaamsathi.company.event;

import java.util.List;
import java.util.UUID;

/**
 * Company CLOSED (final). Listeners: job closes live jobs (→ waiting applications close politely),
 * payment cancels the plan + rejects a waiting payment, notification tells the team.
 * memberIds = owner + recruiters BEFORE the recruiters were removed (so they still get the message).
 */
public record CompanyClosed(UUID companyId, String companyName, String reason, boolean byAdmin,
                            List<UUID> memberIds) {
}
