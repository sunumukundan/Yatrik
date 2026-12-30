-- Seed SUPER_ADMIN user for platform administration
-- This migration creates a platform-level organisation and SUPER_ADMIN account
-- The actual user record with password will be created by SuperAdminSeeder component

-- PostgreSQL upsert: insert the platform organisation if it does not exist yet
INSERT INTO organisation (id, name, gst_no, status, plan, default_language, created_at, updated_at, version)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Yatrik Platform',
    NULL,
    'ACTIVE',
    'ENTERPRISE',
    'en',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    0
)
ON CONFLICT (id) DO NOTHING;

-- Set license seats for platform org
UPDATE organisation SET
    license_admin_seats = 10,
    license_fleet_owner_seats = 20
WHERE id = '00000000-0000-0000-0000-000000000001';

-- Promote superadmin@yatrik.platform user to SUPER_ADMIN role if exists
-- This handles the case where the user was created via signup (ADMIN role) before this migration runs
UPDATE app_user SET
    role = 'SUPER_ADMIN',
    license_seat_active = TRUE,
    status = 'ACTIVE'
WHERE email = 'superadmin@yatrik.platform';