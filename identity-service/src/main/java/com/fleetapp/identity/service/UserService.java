package com.fleetapp.identity.service;

import com.fleetapp.common.security.CurrentUser;
import com.fleetapp.identity.domain.AppUser;
import com.fleetapp.identity.domain.UserRole;
import com.fleetapp.identity.domain.UserStatus;
import com.fleetapp.identity.exception.EmailAlreadyRegisteredException;
import com.fleetapp.identity.repository.AppUserRepository;
import com.fleetapp.identity.web.dto.CreateUserDto;
import com.fleetapp.identity.web.dto.UpdateUserDto;
import com.fleetapp.identity.web.dto.UserDto;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom random = new SecureRandom();

    /**
     * Lists all users in the current organisation.
     * Only ADMIN and SUPER_ADMIN can call this.
     */
    @Transactional(readOnly = true)
    public List<UserDto> listUsers() {
        UUID orgId = CurrentUser.get().organisationId();
        return appUserRepository.findByOrganisationIdAndDeletedAtIsNull(orgId)
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Gets a user by ID within the current organisation.
     */
    @Transactional(readOnly = true)
    public UserDto getUser(UUID userId) {
        UUID orgId = CurrentUser.get().organisationId();
        AppUser user = appUserRepository.findByIdAndOrganisationIdAndDeletedAtIsNull(userId, orgId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));
        return toDto(user);
    }

    /**
     * Creates a new user (invites a team member).
     * Only ADMIN and SUPER_ADMIN can call this.
     *
     * The user is created with a random password - they must use "Forgot Password"
     * or OTP login to set their password on first login.
     */
    @Transactional
    public UserDto createUser(CreateUserDto dto) {
        dto.validate();

        UUID orgId = CurrentUser.get().organisationId();
        UUID currentUserId = CurrentUser.get().userId();

        // Check if email already exists globally
        if (appUserRepository.existsByEmailAndDeletedAtIsNull(dto.email())) {
            throw new EmailAlreadyRegisteredException();
        }

        // Check if phone already exists in this organisation
        if (appUserRepository.findFirstByPhoneAndDeletedAtIsNull(dto.phone()).isPresent()) {
            throw new IllegalArgumentException("Phone number already registered in this organisation");
        }

        // Generate a secure random password
        String rawPassword = generateRandomPassword();
        String passwordHash = passwordEncoder.encode(rawPassword);

        AppUser user = new AppUser();
        user.setEmail(dto.email());
        user.setPasswordHash(passwordHash);
        user.setName(dto.name());
        user.setPhone(dto.phone());
        user.setRole(dto.role());
        user.setStatus(UserStatus.ACTIVE);
        user.setOrganisationId(orgId);
        user.setCreatedBy(currentUserId);
        user.setLicenseSeatActive(dto.role() != UserRole.DRIVER); // Drivers don't need license seats by default

        if (dto.assignedFleetId() != null) {
            user.setAssignedFleetId(dto.assignedFleetId());
        }

        AppUser saved = appUserRepository.save(user);

        log.info("Created user {} with role {} in organisation {}", dto.email(), dto.role(), orgId);

        // Return DTO (password not included for security)
        return toDto(saved);
    }

    /**
     * Updates a user.
     * Only ADMIN and SUPER_ADMIN can call this.
     */
    @Transactional
    public UserDto updateUser(UUID userId, UpdateUserDto dto) {
        if (dto.role() != null) {
            dto.validate();
        }

        UUID orgId = CurrentUser.get().organisationId();
        AppUser user = appUserRepository.findByIdAndOrganisationIdAndDeletedAtIsNull(userId, orgId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));

        // Prevent removing the last ADMIN
        if (dto.role() != null && dto.role() != user.getRole()) {
            if (user.getRole() == UserRole.ADMIN) {
                long adminCount = appUserRepository.countByOrganisationIdAndRoleAndDeletedAtIsNull(orgId, UserRole.ADMIN);
                if (adminCount <= 1) {
                    throw new IllegalStateException("Cannot remove the last ADMIN user");
                }
            }
        }

        if (dto.email() != null && !dto.email().equals(user.getEmail())) {
            if (appUserRepository.existsByEmailAndDeletedAtIsNull(dto.email())) {
                throw new EmailAlreadyRegisteredException();
            }
            user.setEmail(dto.email());
        }
        if (dto.name() != null) user.setName(dto.name());
        if (dto.phone() != null) user.setPhone(dto.phone());
        if (dto.role() != null) user.setRole(dto.role());
        if (dto.status() != null) user.setStatus(dto.status());
        if (dto.assignedFleetId() != null) user.setAssignedFleetId(dto.assignedFleetId());
        if (dto.licenseSeatActive() != null) user.setLicenseSeatActive(dto.licenseSeatActive());

        AppUser saved = appUserRepository.save(user);
        return toDto(saved);
    }

    /**
     * Resets a user's password.
     * Generates a new random password.
     */
    @Transactional
    public String resetPassword(UUID userId) {
        UUID orgId = CurrentUser.get().organisationId();
        AppUser user = appUserRepository.findByIdAndOrganisationIdAndDeletedAtIsNull(userId, orgId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));

        String rawPassword = generateRandomPassword();
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        appUserRepository.save(user);

        log.info("Reset password for user {}", user.getEmail());
        return rawPassword;
    }

    /**
     * Deactivates a user (soft delete).
     * Only ADMIN and SUPER_ADMIN can call this.
     */
    @Transactional
    public void deactivateUser(UUID userId) {
        UUID orgId = CurrentUser.get().organisationId();
        AppUser user = appUserRepository.findByIdAndOrganisationIdAndDeletedAtIsNull(userId, orgId)
                .orElseThrow(() -> new EntityNotFoundException("User not found: " + userId));

        // Prevent deactivating yourself
        if (user.getId().equals(CurrentUser.get().userId())) {
            throw new IllegalStateException("Cannot deactivate your own account");
        }

        // Prevent removing the last ADMIN
        if (user.getRole() == UserRole.ADMIN) {
            long adminCount = appUserRepository.countByOrganisationIdAndRoleAndDeletedAtIsNull(orgId, UserRole.ADMIN);
            if (adminCount <= 1) {
                throw new IllegalStateException("Cannot deactivate the last ADMIN user");
            }
        }

        user.setStatus(UserStatus.DISABLED);
        user.setDeletedAt(java.time.Instant.now());
        appUserRepository.save(user);
    }

    private String generateRandomPassword() {
        byte[] bytes = new byte[16];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private UserDto toDto(AppUser user) {
        return new UserDto(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getPhone(),
                user.getRole(),
                user.getStatus(),
                user.getOrganisationId(),
                user.getAssignedFleetId(),
                user.getLicenseSeatActive(),
                user.getCreatedBy()
        );
    }
}