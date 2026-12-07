-- Add white-label fields to organisation table
-- This migration adds the white-label/branding columns that were added to the Organisation entity

ALTER TABLE organisation ADD COLUMN IF NOT EXISTS display_name VARCHAR(200);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS logo_url VARCHAR(500);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS primary_color VARCHAR(7);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS accent_color VARCHAR(7);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS support_email VARCHAR(150);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS support_phone VARCHAR(20);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS favicon_url VARCHAR(500);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS custom_domain VARCHAR(500);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS enable_branded_login BOOLEAN DEFAULT FALSE;
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS enable_custom_domain BOOLEAN DEFAULT FALSE;
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS terms_of_service_url VARCHAR(500);
ALTER TABLE organisation ADD COLUMN IF NOT EXISTS privacy_policy_url VARCHAR(500);