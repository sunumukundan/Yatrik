package com.fleetapp.identity.web.dto;

/**
 * DTO for white-label preview configuration.
 * Used by both SUPER_ADMIN and tenants to render branded UI.
 */
public record WhiteLabelPreviewDto(
        String displayName,
        String logoUrl,
        String primaryColor,
        String accentColor,
        String faviconUrl,
        String supportEmail,
        String supportPhone,
        Boolean enableBrandedLogin,
        String termsOfServiceUrl,
        String privacyPolicyUrl
) {
}