package com.fleetapp.identity.web.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * DTO for white-label configuration of an organisation.
 * Used by SUPER_ADMIN to configure tenant branding.
 */
public record WhiteLabelDto(
        @Size(max = 200) String displayName,
        @Size(max = 500) String logoUrl,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Primary color must be a valid hex color (e.g., #FF5733)") String primaryColor,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Accent color must be a valid hex color (e.g., #FF5733)") String accentColor,
        @Size(max = 150) String supportEmail,
        @Size(max = 20) String supportPhone,
        @Size(max = 500) String faviconUrl,
        @Size(max = 500) String customDomain,
        Boolean enableBrandedLogin,
        Boolean enableCustomDomain,
        String termsOfServiceUrl,
        String privacyPolicyUrl
) {
    // Validation can be added if needed
}