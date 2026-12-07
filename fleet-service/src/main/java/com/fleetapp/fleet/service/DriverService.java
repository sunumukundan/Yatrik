package com.fleetapp.fleet.service;

import com.fleetapp.common.security.CurrentUser;
import com.fleetapp.fleet.domain.Driver;
import com.fleetapp.fleet.domain.DriverStatus;
import com.fleetapp.fleet.repository.DriverRepository;
import com.fleetapp.fleet.web.dto.DriverCreateDto;
import com.fleetapp.fleet.web.dto.DriverUpdateDto;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DriverService {

    private final DriverRepository driverRepository;

    public List<Driver> list() {
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return driverRepository.findByOrganisationIdAndAssignedFleetIdAndDeletedAtIsNull(orgId, fleetId);
        }
        return driverRepository.findByOrganisationIdAndDeletedAtIsNull(orgId);
    }

    public Driver get(UUID id) {
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return driverRepository.findByIdAndOrganisationIdAndAssignedFleetIdAndDeletedAtIsNull(id, orgId, fleetId)
                    .orElseThrow(() -> new EntityNotFoundException("Driver not found: " + id));
        }
        return driverRepository.findByIdAndOrganisationIdAndDeletedAtIsNull(id, orgId)
                .orElseThrow(() -> new EntityNotFoundException("Driver not found: " + id));
    }

    @Transactional
    public Driver create(DriverCreateDto dto) {
        CurrentUser user = CurrentUser.get();
        Driver driver = new Driver();
        driver.setOrganisationId(user.organisationId());
        driver.setName(dto.name());
        driver.setPhone(dto.phone());
        driver.setLicenceNo(dto.licenceNo());
        driver.setLicenceExpiry(dto.licenceExpiry());
        driver.setCreatedBy(user.userId());

        // Set assignedFleetId: FLEET_OWNER gets it from JWT; ADMIN/SUPER_ADMIN can specify
        UUID fleetId = resolveAssignedFleetId(user, dto.assignedFleetId());
        driver.setAssignedFleetId(fleetId);

        return driverRepository.save(driver);
    }

    @Transactional
    public Driver update(UUID id, DriverUpdateDto dto) {
        Driver driver = get(id);
        if (dto.name() != null) {
            driver.setName(dto.name());
        }
        if (dto.phone() != null) {
            driver.setPhone(dto.phone());
        }
        if (dto.licenceNo() != null) {
            driver.setLicenceNo(dto.licenceNo());
        }
        if (dto.licenceExpiry() != null) {
            driver.setLicenceExpiry(dto.licenceExpiry());
        }
        if (dto.status() != null) {
            driver.setStatus(dto.status());
        }
        if (dto.assignedFleetId() != null) {
            driver.setAssignedFleetId(dto.assignedFleetId());
        }
        return driverRepository.save(driver);
    }

    @Transactional
    public void delete(UUID id) {
        Driver driver = get(id);
        driver.setDeletedAt(java.time.Instant.now());
        driverRepository.save(driver);
    }

    private UUID resolveAssignedFleetId(CurrentUser user, UUID dtoFleetId) {
        if (isFleetOwner(user)) {
            // FLEET_OWNER always gets their fleet from JWT
            return userAssignedFleetId(user);
        }
        // ADMIN/SUPER_ADMIN can specify or leave null
        return dtoFleetId;
    }

    private boolean isFleetOwner(CurrentUser user) {
        return "FLEET_OWNER".equals(user.role());
    }

    private UUID userAssignedFleetId(CurrentUser user) {
        String fleetClaim = extractFleetClaim();
        if (fleetClaim != null) {
            return UUID.fromString(fleetClaim);
        }
        throw new IllegalStateException("FLEET_OWNER user has no assigned fleet");
    }

    private String extractFleetClaim() {
        String token = CurrentUser.get().token();
        if (token == null) return null;

        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) return null;

            String payload = new String(java.util.Base64.getUrlDecoder().decode(parts[1]), java.nio.charset.StandardCharsets.UTF_8);
            var json = new com.fasterxml.jackson.databind.ObjectMapper().readTree(payload);
            return json.has("fleet") ? json.get("fleet").asText() : null;
        } catch (Exception e) {
            return null;
        }
    }
}
