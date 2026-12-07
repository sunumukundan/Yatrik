-- Add fleet assignment for FLEET_OWNER role to documents
-- A FLEET_OWNER only sees documents for vehicles/drivers in their fleet
-- Null means the record is visible to ADMIN/SUPER_ADMIN roles

ALTER TABLE vehicle_document
    ADD COLUMN assigned_fleet_id UUID;

ALTER TABLE driver_document
    ADD COLUMN assigned_fleet_id UUID;

-- Indexes for fleet-scoped queries
CREATE INDEX idx_vehicle_document_fleet ON vehicle_document (assigned_fleet_id);
CREATE INDEX idx_driver_document_fleet ON driver_document (assigned_fleet_id);