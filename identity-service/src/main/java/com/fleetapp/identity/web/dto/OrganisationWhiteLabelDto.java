package com.fleetapp.identity.web.dto;

import com.fleetapp.identity.domain.OrgStatus;
import com.fleetapp.identity.domain.SubscriptionPlan;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/**
 * Complete organisation DTO with white-label configuration.
 * Used by SUPER_ADMIN for full organisation management.
 */
public record OrganisationWhiteLabelDto(
        UUID id,
        String name,
        String gstNo,
        OrgStatus status,
        SubscriptionPlan plan,
        String defaultLanguage,

        // White-label fields
        String displayName,
        String logoUrl,
        String primaryColor,
        String accentColor,
        String supportEmail,
        String supportPhone,
        String faviconUrl,
        String customDomain,
        Boolean enableBrandedLogin,
        Boolean enableCustomDomain,
        String termsOfServiceUrl,
        String privacyPolicyUrl,

        // License fields
        Integer licenseAdminSeats,
        Integer licenseFleetOwnerSeats,
        Instant licenseStartDate,
        Instant licenseEndDate,
        Integer licenseGracePeriodDays,

        // Feature flags
        Boolean featureDriversBillable,
        Boolean featureCustomDomain,
        Boolean featureBrandedSender,

        // Timestamps
        Instant createdAt,
        Instant updatedAt,
        UUID createdBy,
        UUID updatedBy
) {
}