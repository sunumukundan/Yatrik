package com.fleetapp.identity.service;

import com.fleetapp.identity.domain.AppUser;
import com.fleetapp.identity.domain.Organisation;
import com.fleetapp.identity.domain.OrgStatus;
import com.fleetapp.identity.domain.SubscriptionPlan;
import com.fleetapp.identity.domain.UserRole;
import com.fleetapp.identity.domain.UserStatus;
import com.fleetapp.identity.repository.AppUserRepository;
import com.fleetapp.identity.repository.OrganisationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Seeds the platform SUPER_ADMIN user on application startup.
 * This component ensures a platform-level SUPER_ADMIN account exists for platform administration.
 * The user belongs to the "Yatrik Platform" organisation with ENTERPRISE plan.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SuperAdminSeeder implements ApplicationRunner {

    private static final UUID PLATFORM_ORG_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final String SUPER_ADMIN_EMAIL = "superadmin@yatrik.platform";

    private final OrganisationRepository organisationRepository;
    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.superadmin.password:ChangeMe123!}")
    private String superAdminPassword;

    @Value("${app.superadmin.create-on-startup:true}")
    private boolean createOnStartup;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!createOnStartup) {
            log.info("SUPER_ADMIN seeding disabled via configuration");
            return;
        }

        seedSuperAdmin();
    }

    /**
     * Creates or updates the SUPER_ADMIN user and platform organisation.
     * Idempotent: safe to run multiple times.
     */
    @Transactional
    public void seedSuperAdmin() {
        log.info("Seeding SUPER_ADMIN user...");

        // 1. Ensure platform organisation exists
        organisationRepository.findById(PLATFORM_ORG_ID).orElseGet(() -> {
            log.info("Creating platform organisation");
            Organisation org = new Organisation();
            org.setId(PLATFORM_ORG_ID);
            org.setName("Yatrik Platform");
            org.setStatus(OrgStatus.ACTIVE);
            org.setPlan(SubscriptionPlan.ENTERPRISE);
            org.setDefaultLanguage("en");
            org.setLicenseAdminSeats(10);
            org.setLicenseFleetOwnerSeats(20);
            return organisationRepository.save(org);
        });

        // 2. Ensure SUPER_ADMIN user exists
        AppUser superAdmin = appUserRepository.findByEmailAndDeletedAtIsNull(SUPER_ADMIN_EMAIL)
                .orElseGet(() -> {
                    log.info("Creating SUPER_ADMIN user: {}", SUPER_ADMIN_EMAIL);
                    AppUser user = new AppUser();
                    user.setEmail(SUPER_ADMIN_EMAIL);
                    user.setPasswordHash(passwordEncoder.encode(superAdminPassword));
                    user.setPhone(""); // Phone is NOT NULL in DB
                    user.setName("Platform Super Admin");
                    user.setRole(UserRole.SUPER_ADMIN);
                    user.setStatus(UserStatus.ACTIVE);
                    user.setOrganisationId(PLATFORM_ORG_ID);
                    user.setLicenseSeatActive(true);
                    user.setLanguage("en");
                    return appUserRepository.save(user);
                });

        // 3. Update existing SUPER_ADMIN if role or status changed
        boolean updated = false;
        if (superAdmin.getRole() != UserRole.SUPER_ADMIN) {
            log.info("Updating existing user {} to SUPER_ADMIN role", SUPER_ADMIN_EMAIL);
            superAdmin.setRole(UserRole.SUPER_ADMIN);
            updated = true;
        }
        if (superAdmin.getStatus() != UserStatus.ACTIVE) {
            log.info("Activating SUPER_ADMIN user: {}", SUPER_ADMIN_EMAIL);
            superAdmin.setStatus(UserStatus.ACTIVE);
            updated = true;
        }
        if (!superAdmin.getLicenseSeatActive()) {
            superAdmin.setLicenseSeatActive(true);
            updated = true;
        }
        if (updated) {
            appUserRepository.save(superAdmin);
        }

        log.info("SUPER_ADMIN seeding complete. User ID: {}", superAdmin.getId());

        // Log warning if using default password
        if ("ChangeMe123!".equals(superAdminPassword)) {
            log.warn("================================================================");
            log.warn("WARNING: SUPER_ADMIN is using the default password!");
            log.warn("Set app.superadmin.password environment variable in production.");
            log.warn("================================================================");
        }
    }
}