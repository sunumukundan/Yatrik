package com.fleetapp.identity.web.dto;

import com.fleetapp.identity.domain.UserRole;
import com.fleetapp.identity.domain.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record UpdateUserDto(
        @Email String email,
        @Size(max = 150) String name,
        @Size(max = 15) String phone,
        UserRole role,
        UserStatus status,
        UUID assignedFleetId,
        Boolean licenseSeatActive
) {
    // Validation: FLEET_OWNER must have assignedFleetId
    public void validate() {
        if (role == UserRole.FLEET_OWNER && assignedFleetId == null) {
            throw new IllegalArgumentException("FLEET_OWNER role requires an assignedFleetId");
        }
    }
}