package com.fleetapp.fleet.web.dto;

import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.util.UUID;

public record VehicleCreateDto(
        @NotBlank String regNo,
        @NotBlank String type,
        String makeModel,
        BigDecimal capacityTons,
        UUID assignedFleetId
) {}
