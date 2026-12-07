-- Add fleet assignment for FLEET_OWNER role
-- A FLEET_OWNER only sees vehicles/drivers/maintenance/work_orders assigned to their fleet
-- Null means the record is visible to ADMIN/SUPER_ADMIN roles

ALTER TABLE vehicle
    ADD COLUMN assigned_fleet_id UUID;

ALTER TABLE driver
    ADD COLUMN assigned_fleet_id UUID;

ALTER TABLE maintenance_record
    ADD COLUMN assigned_fleet_id UUID;

ALTER TABLE work_order
    ADD COLUMN assigned_fleet_id UUID;

-- Indexes for fleet-scoped queries
CREATE INDEX idx_vehicle_fleet ON vehicle (assigned_fleet_id);
CREATE INDEX idx_driver_fleet ON driver (assigned_fleet_id);
CREATE INDEX idx_maintenance_fleet ON maintenance_record (assigned_fleet_id);
CREATE INDEX idx_work_order_fleet ON work_order (assigned_fleet_id);