package com.fleetapp.identity.web;

import com.fleetapp.identity.domain.OrgStatus;
import com.fleetapp.identity.domain.UserStatus;
import com.fleetapp.identity.service.PlatformAdminService;
import com.fleetapp.identity.web.dto.OrganisationWhiteLabelDto;
import com.fleetapp.identity.web.dto.WhiteLabelDto;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Platform-level administration endpoints for SUPER_ADMIN.
 * Provides full organisation management, white-label configuration, and platform analytics.
 */
@RestController
@RequestMapping("/platform/admin")
@RequiredArgsConstructor
@Slf4j
public class PlatformAdminController {

    private final PlatformAdminService platformAdminService;

    /**
     * Platform dashboard metrics.
     * Returns aggregated stats across all organisations.
     */
    @GetMapping("/dashboard")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public Map<String, Object> getPlatformDashboard() {
        log.debug("Platform dashboard requested by user {}", com.fleetapp.common.security.CurrentUser.get().userId());

        PlatformAdminService.PlatformStatsDto stats = platformAdminService.getPlatformStats();

        List<Map<String, Object>> recentOrgs = stats.recentOrganisations().stream()
                .map(o -> {
                    Map<String, Object> m = new java.util.LinkedHashMap<>();
                    m.put("id", o.id().toString());
                    m.put("name", o.name());
                    m.put("status", o.status().name());
                    m.put("plan", o.plan().name());
                    m.put("createdAt", o.createdAt().toString());
                    return m;
                })
                .collect(Collectors.toList());

        Map<String, Object> licenseSeats = new java.util.HashMap<>();
        licenseSeats.put("adminTotal", stats.totalAdminSeats());
        licenseSeats.put("adminUsed", stats.usedAdminSeats());
        licenseSeats.put("adminAvailable", stats.totalAdminSeats() - stats.usedAdminSeats());
        licenseSeats.put("fleetOwnerTotal", stats.totalFleetOwnerSeats());
        licenseSeats.put("fleetOwnerUsed", stats.usedFleetOwnerSeats());
        licenseSeats.put("fleetOwnerAvailable", stats.totalFleetOwnerSeats() - stats.usedFleetOwnerSeats());

        Map<String, Object> response = new java.util.LinkedHashMap<>();
        response.put("totalOrganisations", stats.totalOrganisations());
        response.put("activeOrganisations", stats.activeOrganisations());
        response.put("trialOrganisations", stats.trialOrganisations());
        response.put("graceOrganisations", stats.graceOrganisations());
        response.put("suspendedOrganisations", stats.suspendedOrganisations());
        response.put("totalUsers", stats.totalUsers());
        response.put("activeUsers", stats.activeUsers());
        response.put("roleDistribution", stats.roleDistribution());
        response.put("planDistribution", stats.planDistribution());
        response.put("licenseSeats", licenseSeats);
        response.put("recentOrganisations", recentOrgs);

        return response;
    }

    /**
     * Lists all organisations with full white-label details.
     */
    @GetMapping("/organisations")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public List<OrganisationWhiteLabelDto> listAllOrganisations() {
        log.debug("All organisations list requested by user {}", com.fleetapp.common.security.CurrentUser.get().userId());
        return platformAdminService.listAllOrganisationsWithWhiteLabel();
    }

    /**
     * Gets a single organisation with full white-label details.
     */
    @GetMapping("/organisations/{organisationId}")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public OrganisationWhiteLabelDto getOrganisation(@PathVariable java.util.UUID organisationId) {
        log.debug("Organisation {} requested by user {}", organisationId, com.fleetapp.common.security.CurrentUser.get().userId());
        return platformAdminService.getOrganisationWithWhiteLabel(organisationId);
    }

    /**
     * Creates a new organisation with white-label configuration.
     */
    @PostMapping("/organisations")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public OrganisationWhiteLabelDto createOrganisation(@Valid @RequestBody PlatformAdminService.OrganisationCreateDto dto) {
        log.info("Platform admin creating organisation: {}", dto.name());
        return platformAdminService.createOrganisation(dto);
    }

    /**
     * Updates white-label configuration for an organisation.
     */
    @PutMapping("/organisations/{organisationId}/white-label")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public OrganisationWhiteLabelDto updateWhiteLabel(@PathVariable java.util.UUID organisationId, @Valid @RequestBody WhiteLabelDto dto) {
        log.info("Platform admin updating white-label for organisation {}", organisationId);
        return platformAdminService.updateWhiteLabel(organisationId, dto);
    }

    /**
     * Updates organisation settings (status, plan, license, features).
     */
    @PutMapping("/organisations/{organisationId}/settings")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public OrganisationWhiteLabelDto updateOrganisationSettings(@PathVariable java.util.UUID organisationId, @Valid @RequestBody PlatformAdminService.OrganisationSettingsDto dto) {
        log.info("Platform admin updating settings for organisation {}", organisationId);
        return platformAdminService.updateOrganisationSettings(organisationId, dto);
    }

    /**
     * Suspends an organisation.
     */
    @PostMapping("/organisations/{organisationId}/suspend")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public void suspendOrganisation(@PathVariable java.util.UUID organisationId) {
        log.warn("Platform admin suspending organisation {}", organisationId);
        platformAdminService.suspendOrganisation(organisationId);
    }

    /**
     * Activates an organisation.
     */
    @PostMapping("/organisations/{organisationId}/activate")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public void activateOrganisation(@PathVariable java.util.UUID organisationId) {
        log.info("Platform admin activating organisation {}", organisationId);
        platformAdminService.activateOrganisation(organisationId);
    }

    /**
     * Platform metrics for reports.
     */
    @GetMapping("/reports/metrics")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public Map<String, Object> getPlatformMetrics(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        log.debug("Platform reports metrics requested by user {}", com.fleetapp.common.security.CurrentUser.get().userId());

        List<com.fleetapp.identity.domain.Organisation> allOrgs = platformAdminService.getAllOrganisationsForReports();
        List<com.fleetapp.identity.domain.AppUser> allUsers = platformAdminService.getAllUsersForReports();

        Map<String, Object> metrics = new java.util.HashMap<>();
        metrics.put("totalOrganisations", allOrgs.size());
        metrics.put("activeOrganisations", allOrgs.stream().filter(o -> o.getStatus() == OrgStatus.ACTIVE).count());
        metrics.put("totalUsers", allUsers.size());
        metrics.put("activeUsers", allUsers.stream().filter(u -> u.getStatus() == UserStatus.ACTIVE).count());

        // These would require calls to other services - placeholder values for now
        metrics.put("totalTrips", 0L);
        metrics.put("completedTrips", 0L);
        metrics.put("totalFreight", 0L);
        metrics.put("totalExpenses", 0L);
        metrics.put("totalProfit", 0L);
        metrics.put("monthlyGrowth", 0.0);

        return metrics;
    }

    /**
     * Organisation performance for reports.
     */
    @GetMapping("/reports/organisations")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public List<Map<String, Object>> getOrganisationPerformance(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        log.debug("Organisation performance requested by user {}", com.fleetapp.common.security.CurrentUser.get().userId());

        List<com.fleetapp.identity.domain.Organisation> allOrgs = platformAdminService.getAllOrganisationsForReports();

        return allOrgs.stream().map(o -> {
            long userCount = platformAdminService.countUsersInOrganisation(o.getId());

            Map<String, Object> m = new java.util.HashMap<>();
            m.put("organisationId", o.getId().toString());
            m.put("organisationName", o.getName());
            m.put("plan", o.getPlan().name());
            m.put("userCount", userCount);
            m.put("tripsThisMonth", 0L);
            m.put("freightThisMonth", 0L);
            m.put("profitThisMonth", 0L);
            m.put("marginPercent", 0.0);
            return m;
        }).toList();
    }

    /**
     * Lists all users across all organisations.
     */
    @GetMapping("/users")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public List<PlatformAdminService.PlatformUserDto> listAllUsers() {
        log.debug("All users list requested by user {}", com.fleetapp.common.security.CurrentUser.get().userId());
        return platformAdminService.listAllUsers();
    }

    /**
     * Gets platform stats for dashboard.
     */
    @GetMapping("/stats")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public PlatformAdminService.PlatformStatsDto getPlatformStats() {
        log.debug("Platform stats requested by user {}", com.fleetapp.common.security.CurrentUser.get().userId());
        return platformAdminService.getPlatformStats();
    }

    /**
     * Gets a preview of white-label configuration for an organisation.
     * This is used by the frontend to show what the branded login page would look like.
     */
    @GetMapping("/organisations/{organisationId}/white-label/preview")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public com.fleetapp.identity.web.dto.WhiteLabelPreviewDto getWhiteLabelPreview(@PathVariable java.util.UUID organisationId) {
        log.debug("White-label preview requested for organisation {}", organisationId);
        OrganisationWhiteLabelDto org = platformAdminService.getOrganisationWithWhiteLabel(organisationId);

        return new com.fleetapp.identity.web.dto.WhiteLabelPreviewDto(
                org.displayName() != null ? org.displayName() : org.name(),
                org.logoUrl(),
                org.primaryColor() != null ? org.primaryColor() : "#3B82F6",
                org.accentColor() != null ? org.accentColor() : "#10B981",
                org.faviconUrl(),
                org.supportEmail(),
                org.supportPhone(),
                org.enableBrandedLogin(),
                org.termsOfServiceUrl(),
                org.privacyPolicyUrl()
        );
    }
}