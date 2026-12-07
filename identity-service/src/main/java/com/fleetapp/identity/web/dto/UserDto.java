package com.fleetapp.identity.web.dto;

import com.fleetapp.identity.domain.UserRole;
import com.fleetapp.identity.domain.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record UserDto(
        UUID id,
        @Email @NotBlank String email,
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 15) String phone,
        @NotNull UserRole role,
        UserStatus status,
        UUID organisationId,
        UUID assignedFleetId,
        Boolean licenseSeatActive,
        UUID createdBy
) {}