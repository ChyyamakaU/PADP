-- Offline field data collection & idempotent sync support.
-- Safe/idempotent migration for existing databases.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Farmer registrations
ALTER TABLE farmers ADD COLUMN IF NOT EXISTS client_uuid UUID;
ALTER TABLE farmers ADD COLUMN IF NOT EXISTS captured_at TIMESTAMPTZ;
ALTER TABLE farmers ADD COLUMN IF NOT EXISTS synced_at TIMESTAMPTZ;
ALTER TABLE farmers ADD COLUMN IF NOT EXISTS sync_source VARCHAR(20);

UPDATE farmers SET client_uuid = gen_random_uuid() WHERE client_uuid IS NULL;
UPDATE farmers SET captured_at = COALESCE(created_at, NOW()) WHERE captured_at IS NULL;
UPDATE farmers SET synced_at = COALESCE(created_at, NOW()) WHERE synced_at IS NULL;
UPDATE farmers
SET sync_source = CASE
  WHEN sync_source IN ('online', 'offline_queue') THEN sync_source
  ELSE 'online'
END
WHERE sync_source IS NULL OR sync_source NOT IN ('online', 'offline_queue');

ALTER TABLE farmers ALTER COLUMN client_uuid SET DEFAULT gen_random_uuid();
ALTER TABLE farmers ALTER COLUMN client_uuid SET NOT NULL;
ALTER TABLE farmers ALTER COLUMN captured_at SET DEFAULT NOW();
ALTER TABLE farmers ALTER COLUMN captured_at SET NOT NULL;
ALTER TABLE farmers ALTER COLUMN synced_at SET DEFAULT NOW();
ALTER TABLE farmers ALTER COLUMN synced_at SET NOT NULL;
ALTER TABLE farmers ALTER COLUMN sync_source SET DEFAULT 'online';
ALTER TABLE farmers ALTER COLUMN sync_source SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
    WHERE c.conrelid = 'farmers'::regclass
      AND c.contype = 'u'
      AND a.attname = 'client_uuid'
  ) THEN
    ALTER TABLE farmers ADD CONSTRAINT farmers_client_uuid_key UNIQUE (client_uuid);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'farmers'::regclass
      AND conname = 'farmers_sync_source_check'
  ) THEN
    ALTER TABLE farmers ADD CONSTRAINT farmers_sync_source_check
      CHECK (sync_source IN ('online', 'offline_queue'));
  END IF;
END $$;

-- 2. Extension / field visits
ALTER TABLE extension_visits ADD COLUMN IF NOT EXISTS client_uuid UUID;
ALTER TABLE extension_visits ADD COLUMN IF NOT EXISTS captured_at TIMESTAMPTZ;
ALTER TABLE extension_visits ADD COLUMN IF NOT EXISTS synced_at TIMESTAMPTZ;
ALTER TABLE extension_visits ADD COLUMN IF NOT EXISTS sync_source VARCHAR(20);

UPDATE extension_visits SET client_uuid = gen_random_uuid() WHERE client_uuid IS NULL;
UPDATE extension_visits SET captured_at = COALESCE(created_at, NOW()) WHERE captured_at IS NULL;
UPDATE extension_visits SET synced_at = COALESCE(created_at, NOW()) WHERE synced_at IS NULL;
UPDATE extension_visits
SET sync_source = CASE
  WHEN sync_source IN ('online', 'offline_queue') THEN sync_source
  ELSE 'online'
END
WHERE sync_source IS NULL OR sync_source NOT IN ('online', 'offline_queue');

ALTER TABLE extension_visits ALTER COLUMN client_uuid SET DEFAULT gen_random_uuid();
ALTER TABLE extension_visits ALTER COLUMN client_uuid SET NOT NULL;
ALTER TABLE extension_visits ALTER COLUMN captured_at SET DEFAULT NOW();
ALTER TABLE extension_visits ALTER COLUMN captured_at SET NOT NULL;
ALTER TABLE extension_visits ALTER COLUMN synced_at SET DEFAULT NOW();
ALTER TABLE extension_visits ALTER COLUMN synced_at SET NOT NULL;
ALTER TABLE extension_visits ALTER COLUMN sync_source SET DEFAULT 'online';
ALTER TABLE extension_visits ALTER COLUMN sync_source SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
    WHERE c.conrelid = 'extension_visits'::regclass
      AND c.contype = 'u'
      AND a.attname = 'client_uuid'
  ) THEN
    ALTER TABLE extension_visits ADD CONSTRAINT extension_visits_client_uuid_key UNIQUE (client_uuid);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'extension_visits'::regclass
      AND conname = 'extension_visits_sync_source_check'
  ) THEN
    ALTER TABLE extension_visits ADD CONSTRAINT extension_visits_sync_source_check
      CHECK (sync_source IN ('online', 'offline_queue'));
  END IF;
END $$;
