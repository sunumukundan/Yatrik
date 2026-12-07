package com.fleetapp.identity.repository;

import com.fleetapp.identity.domain.AppUser;
import com.fleetapp.identity.domain.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AppUserRepository extends JpaRepository<AppUser, UUID> {

    Optional<AppUser> findByOrganisationIdAndPhoneAndDeletedAtIsNull(UUID organisationId, String phone);

    Optional<AppUser> findByEmailAndDeletedAtIsNull(String email);

    Optional<AppUser> findFirstByEmailAndDeletedAtIsNull(String email);

    Optional<AppUser> findFirstByPhoneAndDeletedAtIsNull(String phone);

    boolean existsByEmailAndDeletedAtIsNull(String email);

    Optional<AppUser> findByIdAndDeletedAtIsNull(UUID id);

    List<AppUser> findAllByCreatedBy(UUID createdBy);

    long countByCreatedBy(UUID createdBy);

    // User management queries
    List<AppUser> findByOrganisationIdAndDeletedAtIsNull(UUID organisationId);

    Optional<AppUser> findByIdAndOrganisationIdAndDeletedAtIsNull(UUID id, UUID organisationId);

    long countByOrganisationIdAndRoleAndDeletedAtIsNull(UUID organisationId, UserRole role);

    long countByOrganisationIdAndDeletedAtIsNull(UUID organisationId);
}
