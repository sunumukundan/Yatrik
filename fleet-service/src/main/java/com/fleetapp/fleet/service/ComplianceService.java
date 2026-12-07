package com.fleetapp.fleet.service;

import com.fleetapp.common.security.CurrentUser;
import com.fleetapp.fleet.repository.DriverDocumentRepository;
import com.fleetapp.fleet.repository.VehicleDocumentRepository;
import com.fleetapp.fleet.web.dto.DriverDocumentResponse;
import com.fleetapp.fleet.web.dto.VehicleDocumentResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * The documents that are about to expire, or have already.
 *
 * An expired registration, insurance or fitness certificate is a vehicle that cannot
 * legally run, so this is the report an owner checks before dispatching.
 */
@Service
@RequiredArgsConstructor
public class ComplianceService {

    /** Far enough back to catch anything already expired, since a document may have expired years ago. */
    private static final int LOOKBACK_YEARS = 20;

    private final VehicleDocumentRepository vehicleDocumentRepository;
    private final DriverDocumentRepository driverDocumentRepository;

    /**
     * The documents that fall due inside the window, and have not expired yet.
     */
    public List<VehicleDocumentResponse> vehicleDocumentsExpiringWithin(int days) {
        LocalDate from = LocalDate.now();
        LocalDate to = from.plusDays(days);
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return vehicleDocumentRepository
                    .findByOrganisationIdAndAssignedFleetIdAndExpiryDateBetweenAndDeletedAtIsNull(orgId, fleetId, from, to)
                    .stream()
                    .map(VehicleDocumentResponse::from)
                    .toList();
        }
        return vehicleDocumentRepository
                .findByOrganisationIdAndExpiryDateBetweenAndDeletedAtIsNull(orgId, from, to)
                .stream()
                .map(VehicleDocumentResponse::from)
                .toList();
    }

    public List<DriverDocumentResponse> driverDocumentsExpiringWithin(int days) {
        LocalDate from = LocalDate.now();
        LocalDate to = from.plusDays(days);
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return driverDocumentRepository
                    .findByOrganisationIdAndAssignedFleetIdAndExpiryDateBetweenAndDeletedAtIsNull(orgId, fleetId, from, to)
                    .stream()
                    .map(DriverDocumentResponse::from)
                    .toList();
        }
        return driverDocumentRepository
                .findByOrganisationIdAndExpiryDateBetweenAndDeletedAtIsNull(orgId, from, to)
                .stream()
                .map(DriverDocumentResponse::from)
                .toList();
    }

    /**
     * The documents that have ALREADY expired. Separate from the "expiring soon" list
     * because an expired document is a different problem: the vehicle is not legal to
     * run today, not merely at risk of becoming illegal.
     */
    public List<VehicleDocumentResponse> expiredVehicleDocuments() {
        LocalDate today = LocalDate.now();
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return vehicleDocumentRepository
                    .findByOrganisationIdAndAssignedFleetIdAndExpiryDateBetweenAndDeletedAtIsNull(
                            orgId, fleetId, today.minusYears(LOOKBACK_YEARS), today.minusDays(1))
                    .stream()
                    .map(VehicleDocumentResponse::from)
                    .toList();
        }
        return vehicleDocumentRepository
                .findByOrganisationIdAndExpiryDateBetweenAndDeletedAtIsNull(
                        orgId, today.minusYears(LOOKBACK_YEARS), today.minusDays(1))
                .stream()
                .map(VehicleDocumentResponse::from)
                .toList();
    }

    public List<DriverDocumentResponse> expiredDriverDocuments() {
        LocalDate today = LocalDate.now();
        CurrentUser user = CurrentUser.get();
        UUID orgId = user.organisationId();

        if (isFleetOwner(user)) {
            UUID fleetId = userAssignedFleetId(user);
            return driverDocumentRepository
                    .findByOrganisationIdAndAssignedFleetIdAndExpiryDateBetweenAndDeletedAtIsNull(
                            orgId, fleetId, today.minusYears(LOOKBACK_YEARS), today.minusDays(1))
                    .stream()
                    .map(DriverDocumentResponse::from)
                    .toList();
        }
        return driverDocumentRepository
                .findByOrganisationIdAndExpiryDateBetweenAndDeletedAtIsNull(
                        orgId, today.minusYears(LOOKBACK_YEARS), today.minusDays(1))
                .stream()
                .map(DriverDocumentResponse::from)
                .toList();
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
