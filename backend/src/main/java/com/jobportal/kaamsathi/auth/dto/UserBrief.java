package com.jobportal.kaamsathi.auth.dto;

import com.jobportal.kaamsathi.auth.entity.UserStatus;
import com.jobportal.kaamsathi.common.security.Role;

import java.util.UUID;

/** Small user card for admin screens (company owner, team list). emailVerified = status is not UNVERIFIED. */
public record UserBrief(UUID id, String email, String fullName, Role role, UserStatus status, boolean emailVerified) {
}
