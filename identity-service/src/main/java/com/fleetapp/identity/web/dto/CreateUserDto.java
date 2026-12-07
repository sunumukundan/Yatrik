package com.fleetapp.identity.web.dto;

import com.fleetapp.identity.domain.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CreateUserDto(
        @Email @NotBlank String email,
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 15) String phone,
        @NotNull UserRole role,
        UUID assignedFleetId
) {
    // Validation: FLEET_OWNER must have assignedFleetId
    public void validate() {
        if (role == UserRole.FLEET_OWNER && assignedFleetId == null) {
            throw new IllegalArgumentException("FLEET_OWNER role requires an assignedFleetId");
        }
    }
}