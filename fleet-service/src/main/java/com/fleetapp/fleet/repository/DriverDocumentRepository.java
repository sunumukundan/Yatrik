package com.fleetapp.fleet.repository;

import com.fleetapp.fleet.domain.DriverDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface DriverDocumentRepository extends JpaRepository<DriverDocument, UUID> {

    List<DriverDocument> findByDriverIdAndDeletedAtIsNull(UUID driverId);

    List<DriverDocument> findByOrganisationIdAndExpiryDateBetweenAndDeletedAtIsNull(
            UUID organisationId, LocalDate from, LocalDate to);

    // Fleet-scoped queries for FLEET_OWNER role (via Driver.assignedFleetId)
    @Query("SELECT d FROM DriverDocument d JOIN d.driver dr WHERE d.organisationId = :organisationId AND dr.assignedFleetId = :fleetId AND d.deletedAt IS NULL")
    List<DriverDocument> findByOrganisationIdAndAssignedFleetIdAndDeletedAtIsNull(UUID organisationId, UUID fleetId);

    @Query("SELECT d FROM DriverDocument d JOIN d.driver dr WHERE d.organisationId = :organisationId AND dr.assignedFleetId = :fleetId AND d.expiryDate BETWEEN :from AND :to AND d.deletedAt IS NULL")
    List<DriverDocument> findByOrganisationIdAndAssignedFleetIdAndExpiryDateBetweenAndDeletedAtIsNull(
            UUID organisationId, UUID fleetId, LocalDate from, LocalDate to);
}
