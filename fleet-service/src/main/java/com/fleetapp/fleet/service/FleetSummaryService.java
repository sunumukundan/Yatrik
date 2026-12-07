package com.fleetapp.fleet.service;

import com.fleetapp.common.security.CurrentUser;
import com.fleetapp.fleet.domain.DriverStatus;
import com.fleetapp.fleet.domain.VehicleStatus;
import com.fleetapp.fleet.domain.WorkOrderStatus;
import com.fleetapp.fleet.repository.DriverRepository;
import com.fleetapp.fleet.repository.VehicleRepository;
import com.fleetapp.fleet.repository.WorkOrderRepository;
import com.fleetapp.fleet.web.dto.FleetSummaryResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * The dashboard's headline numbers.
 *
 * Everything is counted inside one organisation, so one tenant's fleet never shows up
 * in another's summary.
 */
@Service
@RequiredArgsConstructor
public class FleetSummaryService {

    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;
    private final WorkOrderRepository workOrderRepository;
    private final MaintenanceService maintenanceService;

    public FleetSummaryResponse summary(int dueSoonDays) {
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        boolean isFleetOwner = "FLEET_OWNER".equals(user.role());
        UUID fleetId = isFleetOwner ? userAssignedFleetId(user) : null;

        long totalVehicles = isFleetOwner
            ? vehicleRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, VehicleStatus.ACTIVE)
              + vehicleRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, VehicleStatus.IDLE)
              + vehicleRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, VehicleStatus.IN_SERVICE)
            : vehicleRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, VehicleStatus.ACTIVE)
              + vehicleRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, VehicleStatus.IDLE)
              + vehicleRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, VehicleStatus.IN_SERVICE);

        long openWorkOrders = isFleetOwner
            ? workOrderRepository.findByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, WorkOrderStatus.OPEN).size()
              + workOrderRepository.findByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, WorkOrderStatus.IN_PROGRESS).size()
            : workOrderRepository.findByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, WorkOrderStatus.OPEN).size()
              + workOrderRepository.findByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, WorkOrderStatus.IN_PROGRESS).size();

        long totalDrivers = isFleetOwner
            ? driverRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, DriverStatus.ACTIVE)
              + driverRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, DriverStatus.ON_TRIP)
              + driverRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, DriverStatus.INACTIVE)
            : driverRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, DriverStatus.ACTIVE)
              + driverRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, DriverStatus.ON_TRIP)
              + driverRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, DriverStatus.INACTIVE);

        long activeDrivers = isFleetOwner
            ? driverRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, DriverStatus.ACTIVE)
            : driverRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, DriverStatus.ACTIVE);

        long onTripDrivers = isFleetOwner
            ? driverRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, DriverStatus.ON_TRIP)
            : driverRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, DriverStatus.ON_TRIP);

        return new FleetSummaryResponse(
                totalVehicles,
                isFleetOwner
                    ? vehicleRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, VehicleStatus.ACTIVE)
                    : vehicleRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, VehicleStatus.ACTIVE),
                isFleetOwner
                    ? vehicleRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, VehicleStatus.IDLE)
                    : vehicleRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, VehicleStatus.IDLE),
                isFleetOwner
                    ? vehicleRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, VehicleStatus.IN_SERVICE)
                    : vehicleRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, VehicleStatus.IN_SERVICE),
                isFleetOwner
                    ? vehicleRepository.countByOrganisationIdAndAssignedFleetIdAndStatusAndDeletedAtIsNull(orgId, fleetId, VehicleStatus.RETIRED)
                    : vehicleRepository.countByOrganisationIdAndStatusAndDeletedAtIsNull(orgId, VehicleStatus.RETIRED),
                totalDrivers,
                activeDrivers,
                onTripDrivers,
                openWorkOrders,
                maintenanceService.dueWithin(dueSoonDays).size());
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
