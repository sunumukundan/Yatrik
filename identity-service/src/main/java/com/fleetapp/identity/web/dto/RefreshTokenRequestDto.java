package com.fleetapp.identity.web.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RefreshTokenRequestDto(
        @NotBlank String refreshToken
) {}
