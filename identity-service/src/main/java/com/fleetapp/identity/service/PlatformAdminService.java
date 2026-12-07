package com.fleetapp.identity.service;

import com.fleetapp.common.security.CurrentUser;
import com.fleetapp.identity.domain.Organisation;
import com.fleetapp.identity.domain.OrgStatus;
import com.fleetapp.identity.domain.SubscriptionPlan;
import com.fleetapp.identity.domain.UserRole;
import com.fleetapp.identity.domain.UserStatus;
import com.fleetapp.identity.repository.AppUserRepository;
import com.fleetapp.identity.repository.OrganisationRepository;
import com.fleetapp.identity.web.dto.OrganisationWhiteLabelDto;
import com.fleetapp.identity.web.dto.WhiteLabelDto;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service for platform-level administration (SUPER_ADMIN only).
 * Handles organisation management, white-label configuration, and platform-wide operations.
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class PlatformAdminService {

    private final OrganisationRepository organisationRepository;
    private final AppUserRepository appUserRepository;

    /**
     * Validates that the current user is a SUPER_ADMIN.
     */
    private void requireSuperAdmin() {
        String role = CurrentUser.get().role();
        if (!UserRole.SUPER_ADMIN.name().equals(role)) {
            throw new AccessDeniedException("SUPER_ADMIN role required");
        }
    }

    /**
     * Lists all organisations with full white-label details.
     * Only SUPER_ADMIN can access this.
     */
    @Transactional(readOnly = true)
    public List<OrganisationWhiteLabelDto> listAllOrganisationsWithWhiteLabel() {
        requireSuperAdmin();
        log.debug("Platform admin listing all organisations with white-label details");

        return organisationRepository.findAll().stream()
                .map(this::toWhiteLabelDto)
                .collect(Collectors.toList());
    }

    /**
     * Gets a single organisation with full white-label details.
     * Only SUPER_ADMIN can access this.
     */
    @Transactional(readOnly = true)
    public OrganisationWhiteLabelDto getOrganisationWithWhiteLabel(UUID organisationId) {
        requireSuperAdmin();
        Organisation organisation = organisationRepository.findById(organisationId)
                .orElseThrow(() -> new EntityNotFoundException("Organisation not found: " + organisationId));
        return toWhiteLabelDto(organisation);
    }

    /**
     * Updates white-label configuration for an organisation.
     * Only SUPER_ADMIN can access this.
     */
    @Transactional
    public OrganisationWhiteLabelDto updateWhiteLabel(UUID organisationId, WhiteLabelDto dto) {
        requireSuperAdmin();
        log.info("Platform admin updating white-label for organisation {}", organisationId);

        Organisation organisation = organisationRepository.findById(organisationId)
                .orElseThrow(() -> new EntityNotFoundException("Organisation not found: " + organisationId));

        // Update white-label fields
        if (dto.displayName() != null) organisation.setDisplayName(dto.displayName());
        if (dto.logoUrl() != null) organisation.setLogoUrl(dto.logoUrl());
        if (dto.primaryColor() != null) organisation.setPrimaryColor(dto.primaryColor());
        if (dto.accentColor() != null) organisation.setAccentColor(dto.accentColor());
        if (dto.supportEmail() != null) organisation.setSupportEmail(dto.supportEmail());
        if (dto.supportPhone() != null) organisation.setSupportPhone(dto.supportPhone());
        if (dto.faviconUrl() != null) organisation.setFaviconUrl(dto.faviconUrl());
        if (dto.customDomain() != null) organisation.setCustomDomain(dto.customDomain());
        if (dto.enableBrandedLogin() != null) organisation.setEnableBrandedLogin(dto.enableBrandedLogin());
        if (dto.enableCustomDomain() != null) organisation.setEnableCustomDomain(dto.enableCustomDomain());
        if (dto.termsOfServiceUrl() != null) organisation.setTermsOfServiceUrl(dto.termsOfServiceUrl());
        if (dto.privacyPolicyUrl() != null) organisation.setPrivacyPolicyUrl(dto.privacyPolicyUrl());

        Organisation saved = organisationRepository.save(organisation);
        log.info("White-label updated for organisation {}", organisationId);
        return toWhiteLabelDto(saved);
    }

    /**
     * Updates organisation status, plan, and license settings.
     * Only SUPER_ADMIN can access this.
     */
    @Transactional
    public OrganisationWhiteLabelDto updateOrganisationSettings(UUID organisationId, OrganisationSettingsDto dto) {
        requireSuperAdmin();
        log.info("Platform admin updating settings for organisation {}", organisationId);

        Organisation organisation = organisationRepository.findById(organisationId)
                .orElseThrow(() -> new EntityNotFoundException("Organisation not found: " + organisationId));

        if (dto.status() != null) organisation.setStatus(dto.status());
        if (dto.plan() != null) organisation.setPlan(dto.plan());
        if (dto.defaultLanguage() != null) organisation.setDefaultLanguage(dto.defaultLanguage());
        if (dto.licenseAdminSeats() != null) organisation.setLicenseAdminSeats(dto.licenseAdminSeats());
        if (dto.licenseFleetOwnerSeats() != null) organisation.setLicenseFleetOwnerSeats(dto.licenseFleetOwnerSeats());
        if (dto.licenseStartDate() != null) organisation.setLicenseStartDate(dto.licenseStartDate());
        if (dto.licenseEndDate() != null) organisation.setLicenseEndDate(dto.licenseEndDate());
        if (dto.licenseGracePeriodDays() != null) organisation.setLicenseGracePeriodDays(dto.licenseGracePeriodDays());
        if (dto.featureDriversBillable() != null) organisation.setFeatureDriversBillable(dto.featureDriversBillable());
        if (dto.featureCustomDomain() != null) organisation.setFeatureCustomDomain(dto.featureCustomDomain());
        if (dto.featureBrandedSender() != null) organisation.setFeatureBrandedSender(dto.featureBrandedSender());

        Organisation saved = organisationRepository.save(organisation);
        log.info("Organisation settings updated for {}", organisationId);
        return toWhiteLabelDto(saved);
    }

    /**
     * Creates a new organisation with white-label configuration.
     * Only SUPER_ADMIN can access this.
     */
    @Transactional
    public OrganisationWhiteLabelDto createOrganisation(OrganisationCreateDto dto) {
        requireSuperAdmin();
        log.info("Platform admin creating new organisation: {}", dto.name());

        Organisation organisation = new Organisation();
        organisation.setName(dto.name());
        organisation.setGstNo(dto.gstNo());
        organisation.setStatus(dto.status() != null ? dto.status() : OrgStatus.TRIAL);
        organisation.setPlan(dto.plan() != null ? dto.plan() : SubscriptionPlan.FREE);
        organisation.setDefaultLanguage(dto.defaultLanguage() != null ? dto.defaultLanguage() : "en");

        // White-label
        if (dto.displayName() != null) organisation.setDisplayName(dto.displayName());
        if (dto.logoUrl() != null) organisation.setLogoUrl(dto.logoUrl());
        if (dto.primaryColor() != null) organisation.setPrimaryColor(dto.primaryColor());
        if (dto.accentColor() != null) organisation.setAccentColor(dto.accentColor());
        if (dto.supportEmail() != null) organisation.setSupportEmail(dto.supportEmail());
        if (dto.supportPhone() != null) organisation.setSupportPhone(dto.supportPhone());
        if (dto.faviconUrl() != null) organisation.setFaviconUrl(dto.faviconUrl());
        if (dto.customDomain() != null) organisation.setCustomDomain(dto.customDomain());
        if (dto.enableBrandedLogin() != null) organisation.setEnableBrandedLogin(dto.enableBrandedLogin());
        if (dto.enableCustomDomain() != null) organisation.setEnableCustomDomain(dto.enableCustomDomain());
        if (dto.termsOfServiceUrl() != null) organisation.setTermsOfServiceUrl(dto.termsOfServiceUrl());
        if (dto.privacyPolicyUrl() != null) organisation.setPrivacyPolicyUrl(dto.privacyPolicyUrl());

        // License
        if (dto.licenseAdminSeats() != null) organisation.setLicenseAdminSeats(dto.licenseAdminSeats());
        if (dto.licenseFleetOwnerSeats() != null) organisation.setLicenseFleetOwnerSeats(dto.licenseFleetOwnerSeats());
        if (dto.licenseStartDate() != null) organisation.setLicenseStartDate(dto.licenseStartDate());
        if (dto.licenseEndDate() != null) organisation.setLicenseEndDate(dto.licenseEndDate());
        if (dto.licenseGracePeriodDays() != null) organisation.setLicenseGracePeriodDays(dto.licenseGracePeriodDays());

        // Features
        if (dto.featureDriversBillable() != null) organisation.setFeatureDriversBillable(dto.featureDriversBillable());
        if (dto.featureCustomDomain() != null) organisation.setFeatureCustomDomain(dto.featureCustomDomain());
        if (dto.featureBrandedSender() != null) organisation.setFeatureBrandedSender(dto.featureBrandedSender());

        Organisation saved = organisationRepository.save(organisation);
        log.info("Created organisation {} with id {}", saved.getName(), saved.getId());
        return toWhiteLabelDto(saved);
    }

    /**
     * Suspends an organisation (SUPER_ADMIN only).
     */
    @Transactional
    public void suspendOrganisation(UUID organisationId) {
        requireSuperAdmin();
        log.warn("Platform admin suspending organisation {}", organisationId);

        Organisation organisation = organisationRepository.findById(organisationId)
                .orElseThrow(() -> new EntityNotFoundException("Organisation not found: " + organisationId));

        organisation.setStatus(OrgStatus.SUSPENDED);
        organisationRepository.save(organisation);
        log.info("Organisation {} suspended", organisationId);
    }

    /**
     * Activates an organisation (SUPER_ADMIN only).
     */
    @Transactional
    public void activateOrganisation(UUID organisationId) {
        requireSuperAdmin();
        log.info("Platform admin activating organisation {}", organisationId);

        Organisation organisation = organisationRepository.findById(organisationId)
                .orElseThrow(() -> new EntityNotFoundException("Organisation not found: " + organisationId));

        organisation.setStatus(OrgStatus.ACTIVE);
        organisationRepository.save(organisation);
        log.info("Organisation {} activated", organisationId);
    }

    /**
     * Gets platform-wide statistics for the dashboard.
     */
    @Transactional(readOnly = true)
    public PlatformStatsDto getPlatformStats() {
        requireSuperAdmin();

        List<Organisation> allOrgs = organisationRepository.findAll();
        List<com.fleetapp.identity.domain.AppUser> allUsers = appUserRepository.findAll();

        long activeOrgs = allOrgs.stream().filter(o -> o.getStatus() == OrgStatus.ACTIVE).count();
        long trialOrgs = allOrgs.stream().filter(o -> o.getStatus() == OrgStatus.TRIAL).count();
        long graceOrgs = allOrgs.stream().filter(o -> o.getStatus() == OrgStatus.GRACE).count();
        long suspendedOrgs = allOrgs.stream().filter(o -> o.getStatus() == OrgStatus.SUSPENDED).count();

        long totalUsers = allUsers.size();
        long activeUsers = allUsers.stream().filter(u -> u.getStatus() == UserStatus.ACTIVE).count();

        // Role distribution
        java.util.Map<UserRole, Long> roleDist = new java.util.HashMap<>();
        for (UserRole role : UserRole.values()) {
            long count = allUsers.stream().filter(u -> u.getRole() == role).count();
            roleDist.put(role, count);
        }

        // Plan distribution
        java.util.Map<SubscriptionPlan, Long> planDist = new java.util.HashMap<>();
        for (SubscriptionPlan plan : SubscriptionPlan.values()) {
            long count = allOrgs.stream().filter(o -> o.getPlan() == plan).count();
            planDist.put(plan, count);
        }

        // License usage
        long totalAdminSeats = allOrgs.stream().mapToLong(o -> o.getLicenseAdminSeats() != null ? o.getLicenseAdminSeats() : 0).sum();
        long totalFleetOwnerSeats = allOrgs.stream().mapToLong(o -> o.getLicenseFleetOwnerSeats() != null ? o.getLicenseFleetOwnerSeats() : 0).sum();
        long usedAdminSeats = allUsers.stream().filter(u -> u.getRole() == UserRole.ADMIN && u.getLicenseSeatActive()).count();
        long usedFleetOwnerSeats = allUsers.stream().filter(u -> u.getRole() == UserRole.FLEET_OWNER && u.getLicenseSeatActive()).count();

        // Recent organisations (last 5, ordered by created date descending)
        List<RecentOrganisationDto> recentOrgs = allOrgs.stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .limit(5)
                .map(o -> new RecentOrganisationDto(o.getId(), o.getName(), o.getStatus(), o.getPlan(), o.getCreatedAt()))
                .collect(Collectors.toList());

        return new PlatformStatsDto(
                allOrgs.size(), activeOrgs, trialOrgs, graceOrgs, suspendedOrgs,
                totalUsers, activeUsers,
                roleDist, planDist,
                totalAdminSeats, usedAdminSeats,
                totalFleetOwnerSeats, usedFleetOwnerSeats,
                recentOrgs
        );
    }

    /**
     * Lists all users across all organisations with full details.
     * Only SUPER_ADMIN can access this.
     */
    @Transactional(readOnly = true)
    public List<PlatformUserDto> listAllUsers() {
        requireSuperAdmin();
        return appUserRepository.findAll().stream()
                .map(this::toPlatformUserDto)
                .collect(Collectors.toList());
    }

    /**
     * Gets all organisations for reports.
     */
    public List<Organisation> getAllOrganisationsForReports() {
        return organisationRepository.findAll();
    }

    /**
     * Gets all users for reports.
     */
    public List<com.fleetapp.identity.domain.AppUser> getAllUsersForReports() {
        return appUserRepository.findAll();
    }

    /**
     * Counts users in an organisation.
     */
    public long countUsersInOrganisation(UUID organisationId) {
        return appUserRepository.countByOrganisationIdAndDeletedAtIsNull(organisationId);
    }

    private OrganisationWhiteLabelDto toWhiteLabelDto(Organisation o) {
        return new OrganisationWhiteLabelDto(
                o.getId(),
                o.getName(),
                o.getGstNo(),
                o.getStatus(),
                o.getPlan(),
                o.getDefaultLanguage(),
                o.getDisplayName(),
                o.getLogoUrl(),
                o.getPrimaryColor(),
                o.getAccentColor(),
                o.getSupportEmail(),
                o.getSupportPhone(),
                o.getFaviconUrl(),
                o.getCustomDomain(),
                o.getEnableBrandedLogin(),
                o.getEnableCustomDomain(),
                o.getTermsOfServiceUrl(),
                o.getPrivacyPolicyUrl(),
                o.getLicenseAdminSeats(),
                o.getLicenseFleetOwnerSeats(),
                o.getLicenseStartDate(),
                o.getLicenseEndDate(),
                o.getLicenseGracePeriodDays(),
                o.getFeatureDriversBillable(),
                o.getFeatureCustomDomain(),
                o.getFeatureBrandedSender(),
                o.getCreatedAt(),
                o.getUpdatedAt(),
                o.getCreatedBy(),
                null // updatedBy not available in AuditedEntity
        );
    }

    private PlatformUserDto toPlatformUserDto(com.fleetapp.identity.domain.AppUser u) {
        return new PlatformUserDto(
                u.getId(),
                u.getEmail(),
                u.getName(),
                u.getPhone(),
                u.getRole(),
                u.getStatus(),
                u.getOrganisationId(),
                u.getAssignedFleetId(),
                u.getLicenseSeatActive(),
                u.getCreatedBy(),
                u.getCreatedAt(),
                u.getUpdatedAt()
        );
    }

    // Inner DTOs for PlatformAdminService
    public record OrganisationSettingsDto(
            OrgStatus status,
            SubscriptionPlan plan,
            String defaultLanguage,
            Integer licenseAdminSeats,
            Integer licenseFleetOwnerSeats,
            Instant licenseStartDate,
            Instant licenseEndDate,
            Integer licenseGracePeriodDays,
            Boolean featureDriversBillable,
            Boolean featureCustomDomain,
            Boolean featureBrandedSender
    ) {}

    public record OrganisationCreateDto(
            String name,
            String gstNo,
            OrgStatus status,
            SubscriptionPlan plan,
            String defaultLanguage,
            // White-label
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
            // License
            Integer licenseAdminSeats,
            Integer licenseFleetOwnerSeats,
            Instant licenseStartDate,
            Instant licenseEndDate,
            Integer licenseGracePeriodDays,
            // Features
            Boolean featureDriversBillable,
            Boolean featureCustomDomain,
            Boolean featureBrandedSender
    ) {}

    public record PlatformStatsDto(
            long totalOrganisations,
            long activeOrganisations,
            long trialOrganisations,
            long graceOrganisations,
            long suspendedOrganisations,
            long totalUsers,
            long activeUsers,
            java.util.Map<UserRole, Long> roleDistribution,
            java.util.Map<SubscriptionPlan, Long> planDistribution,
            long totalAdminSeats,
            long usedAdminSeats,
            long totalFleetOwnerSeats,
            long usedFleetOwnerSeats,
            List<RecentOrganisationDto> recentOrganisations
    ) {}

    public record RecentOrganisationDto(
            UUID id,
            String name,
            OrgStatus status,
            SubscriptionPlan plan,
            Instant createdAt
    ) {}

    public record PlatformUserDto(
            UUID id,
            String email,
            String name,
            String phone,
            UserRole role,
            UserStatus status,
            UUID organisationId,
            UUID assignedFleetId,
            Boolean licenseSeatActive,
            UUID createdBy,
            Instant createdAt,
            Instant updatedAt
    ) {}
}