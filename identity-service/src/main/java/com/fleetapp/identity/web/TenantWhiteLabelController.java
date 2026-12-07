package com.fleetapp.identity.web;

import com.fleetapp.identity.domain.Organisation;
import com.fleetapp.identity.repository.OrganisationRepository;
import com.fleetapp.identity.web.dto.WhiteLabelPreviewDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Tenant-facing white-label configuration endpoint.
 * Allows authenticated users to fetch their organisation's branding for login pages, etc.
 */
@RestController
@RequestMapping("/tenant/white-label")
@RequiredArgsConstructor
@Slf4j
public class TenantWhiteLabelController {

    private final OrganisationRepository organisationRepository;

    /**
     * Gets the white-label configuration for the current user's organisation.
     * Used by the frontend to render branded login pages, dashboards, etc.
     * Available to all authenticated users within the organisation.
     */
    @GetMapping
    @PreAuthorize("true") // Any authenticated user in the organisation
    public WhiteLabelPreviewDto getMyOrganisationWhiteLabel() {
        UUID orgId = com.fleetapp.common.security.CurrentUser.get().organisationId();
        log.debug("White-label config requested for organisation {}", orgId);

        Organisation org = organisationRepository.findById(orgId)
                .orElseThrow(() -> new IllegalStateException("Organisation not found: " + orgId));

        return new WhiteLabelPreviewDto(
                org.getDisplayName() != null ? org.getDisplayName() : org.getName(),
                org.getLogoUrl(),
                org.getPrimaryColor() != null ? org.getPrimaryColor() : "#3B82F6",
                org.getAccentColor() != null ? org.getAccentColor() : "#10B981",
                org.getFaviconUrl(),
                org.getSupportEmail(),
                org.getSupportPhone(),
                org.getEnableBrandedLogin(),
                org.getTermsOfServiceUrl(),
                org.getPrivacyPolicyUrl()
        );
    }

    /**
     * Gets white-label configuration by organisation ID (for cross-org scenarios).
     * Only SUPER_ADMIN can access this.
     */
    @GetMapping("/{organisationId}")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public WhiteLabelPreviewDto getOrganisationWhiteLabel(@PathVariable UUID organisationId) {
        log.debug("White-label config requested for organisation {} by super admin", organisationId);

        Organisation org = organisationRepository.findById(organisationId)
                .orElseThrow(() -> new IllegalStateException("Organisation not found: " + organisationId));

        return new WhiteLabelPreviewDto(
                org.getDisplayName() != null ? org.getDisplayName() : org.getName(),
                org.getLogoUrl(),
                org.getPrimaryColor() != null ? org.getPrimaryColor() : "#3B82F6",
                org.getAccentColor() != null ? org.getAccentColor() : "#10B981",
                org.getFaviconUrl(),
                org.getSupportEmail(),
                org.getSupportPhone(),
                org.getEnableBrandedLogin(),
                org.getTermsOfServiceUrl(),
                org.getPrivacyPolicyUrl()
        );
    }
}