package com.fleetapp.fleet.repository;

import com.fleetapp.fleet.domain.VehicleDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface VehicleDocumentRepository extends JpaRepository<VehicleDocument, UUID> {

    List<VehicleDocument> findByVehicleIdAndDeletedAtIsNull(UUID vehicleId);

    // Powers the expiry-reminder job: documents expiring within the window, not yet reminded today.
    List<VehicleDocument> findByOrganisationIdAndExpiryDateBetweenAndDeletedAtIsNull(
            UUID organisationId, LocalDate from, LocalDate to);

    // Fleet-scoped queries for FLEET_OWNER role (via Vehicle.assignedFleetId)
    @Query("SELECT d FROM VehicleDocument d JOIN d.vehicle v WHERE d.organisationId = :organisationId AND v.assignedFleetId = :fleetId AND d.deletedAt IS NULL")
    List<VehicleDocument> findByOrganisationIdAndAssignedFleetIdAndDeletedAtIsNull(UUID organisationId, UUID fleetId);

    @Query("SELECT d FROM VehicleDocument d JOIN d.vehicle v WHERE d.organisationId = :organisationId AND v.assignedFleetId = :fleetId AND d.expiryDate BETWEEN :from AND :to AND d.deletedAt IS NULL")
    List<VehicleDocument> findByOrganisationIdAndAssignedFleetIdAndExpiryDateBetweenAndDeletedAtIsNull(
            UUID organisationId, UUID fleetId, LocalDate from, LocalDate to);
}
