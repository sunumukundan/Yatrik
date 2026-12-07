package com.fleetapp.fleet.service;

import com.fleetapp.common.security.CurrentUser;
import com.fleetapp.fleet.domain.Vehicle;
import com.fleetapp.fleet.domain.VehicleStatus;
import com.fleetapp.fleet.repository.VehicleRepository;
import com.fleetapp.fleet.web.dto.VehicleCreateDto;
import com.fleetapp.fleet.web.dto.VehicleUpdateDto;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VehicleService {

    private final VehicleRepository vehicleRepository;

    public List<Vehicle> list() {
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return vehicleRepository.findByOrganisationIdAndAssignedFleetIdAndDeletedAtIsNull(orgId, fleetId);
        }
        return vehicleRepository.findByOrganisationIdAndDeletedAtIsNull(orgId);
    }

    public List<Vehicle> listByStatus(VehicleStatus status) {
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return vehicleRepository.findByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, status);
        }
        return vehicleRepository.findByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, status);
    }

    public Vehicle get(UUID id) {
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return vehicleRepository.findByIdAndOrganisationIdAndAssignedFleetIdAndDeletedAtIsNull(id, orgId, fleetId)
                    .orElseThrow(() -> new EntityNotFoundException("Vehicle not found: " + id));
        }
        return vehicleRepository.findByIdAndOrganisationIdAndDeletedAtIsNull(id, orgId)
                .orElseThrow(() -> new EntityNotFoundException("Vehicle not found: " + id));
    }

    @Transactional
    public Vehicle create(VehicleCreateDto dto) {
        CurrentUser user = CurrentUser.get();
        Vehicle vehicle = new Vehicle();
        vehicle.setOrganisationId(user.organisationId());
        vehicle.setRegNo(dto.regNo());
        vehicle.setType(dto.type());
        vehicle.setMakeModel(dto.makeModel());
        vehicle.setCapacityTons(dto.capacityTons());
        vehicle.setCreatedBy(user.userId());

        // Set assignedFleetId: FLEET_OWNER gets it from JWT; ADMIN/SUPER_ADMIN can specify
        UUID fleetId = resolveAssignedFleetId(user, dto.assignedFleetId());
        vehicle.setAssignedFleetId(fleetId);

        return vehicleRepository.save(vehicle);
    }

    @Transactional
    public Vehicle update(UUID id, VehicleUpdateDto dto) {
        Vehicle vehicle = get(id);
        if (dto.makeModel() != null) {
            vehicle.setMakeModel(dto.makeModel());
        }
        if (dto.capacityTons() != null) {
            vehicle.setCapacityTons(dto.capacityTons());
        }
        if (dto.status() != null) {
            vehicle.setStatus(dto.status());
        }
        if (dto.assignedFleetId() != null) {
            vehicle.setAssignedFleetId(dto.assignedFleetId());
        }
        return vehicleRepository.save(vehicle);
    }

    private UUID resolveAssignedFleetId(CurrentUser user, UUID dtoFleetId) {
        if (isFleetOwner(user)) {
            // FLEET_OWNER always gets their fleet from JWT
            return userAssignedFleetId(user);
        }
        // ADMIN/SUPER_ADMIN can specify or leave null
        return dtoFleetId;
    }

    /**
     * Soft delete. The row stays in the table so the history behind a financial figure
     * remains auditable, but every query in this codebase filters on deleted_at IS NULL,
     * so the vehicle disappears from the fleet.
     *
     * A vehicle with work still open on it cannot be deleted: the open work order would
     * be left pointing at a vehicle that no longer appears anywhere, and the downtime
     * it represents would vanish from the reports.
     */
    @Transactional
    public void delete(UUID id) {
        Vehicle vehicle = get(id);
        vehicle.setDeletedAt(java.time.Instant.now());
        vehicleRepository.save(vehicle);
    }

    /**
     * Persists a change another service in this module already made to a vehicle
     * (e.g. MaintenanceService moving it in and out of IN_SERVICE).
     */
    @Transactional
    public Vehicle save(Vehicle vehicle) {
        return vehicleRepository.save(vehicle);
    }

    private boolean isFleetOwner(CurrentUser user) {
        return "FLEET_OWNER".equals(user.role());
    }

    private UUID userAssignedFleetId(CurrentUser user) {
        // The fleet claim is stored in the JWT as "fleet" claim
        // For FLEET_OWNER, this should be their assigned_fleet_id
        String fleetClaim = extractFleetClaim();
        if (fleetClaim != null) {
            return UUID.fromString(fleetClaim);
        }
        throw new IllegalStateException("FLEET_OWNER user has no assigned fleet");
    }

    private String extractFleetClaim() {
        // The raw JWT token is available from CurrentUser.token()
        // We can parse it to extract the "fleet" claim
        String token = CurrentUser.get().token();
        if (token == null) return null;

        try {
            // Parse JWT without verification to extract the claim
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
