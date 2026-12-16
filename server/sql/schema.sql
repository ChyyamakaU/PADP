-- PADP Digital MVP Database Schema
-- Plateau Agricultural Development Programme (Plateau State, Nigeria)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Normalization helpers used for duplicate farmer identity guards.
CREATE OR REPLACE FUNCTION padp_normalize_phone(raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  WITH cleaned AS (
    SELECT regexp_replace(COALESCE(raw, ''), '[[:space:]().-]', '', 'g') AS compact
  ),
  stripped AS (
    SELECT
      compact,
      CASE
        WHEN compact LIKE '+234%' THEN substr(compact, 5)
        WHEN compact LIKE '00234%' THEN substr(compact, 6)
        WHEN compact LIKE '234%' THEN substr(compact, 4)
        ELSE compact
      END AS local
    FROM cleaned
  )
  SELECT CASE
    WHEN local ~ '^0[789][01][0-9]{8}$' THEN local
    WHEN local ~ '^[789][01][0-9]{8}$' THEN '0' || local
    WHEN compact ~ '^0[789][01][0-9]{8}$' THEN compact
    WHEN compact ~ '^[789][01][0-9]{8}$' THEN '0' || compact
    ELSE compact
  END
  FROM stripped;
$$;

CREATE OR REPLACE FUNCTION padp_normalize_name(raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(btrim(regexp_replace(COALESCE(raw, ''), '[[:space:]]+', ' ', 'g')));
$$;

-- 1. Headquarters Departments
CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  code VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Agricultural Zones
CREATE TABLE IF NOT EXISTS zones (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  code VARCHAR(50) NOT NULL UNIQUE,
  headquarters_town VARCHAR(120),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Extension Blocks (under Zones)
CREATE TABLE IF NOT EXISTS blocks (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER NOT NULL REFERENCES zones(id) ON DELETE RESTRICT,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  lga VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (zone_id, name)
);

-- 4. Extension Cells (under Blocks)
CREATE TABLE IF NOT EXISTS cells (
  id SERIAL PRIMARY KEY,
  block_id INTEGER NOT NULL REFERENCES blocks(id) ON DELETE RESTRICT,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (block_id, name)
);

-- 5. Villages (under Cells)
CREATE TABLE IF NOT EXISTS villages (
  id SERIAL PRIMARY KEY,
  cell_id INTEGER NOT NULL REFERENCES cells(id) ON DELETE RESTRICT,
  name VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cell_id, name)
);

-- 6. Staff Users (4-Tier RBAC: Level 1 PM/HQ_ADMIN, Level 2 ZONAL_MANAGER/ZONAL_SUPERVISOR, Level 3 BLOCK_SUPERVISOR, Level 4 VEA)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(30),
  password_hash TEXT NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (
    role IN (
      'PM',
      'HQ_ADMIN',
      'PROGRAMME_MANAGER',
      'ZONAL_SUPERVISOR',
      'ZONAL_MANAGER',
      'BLOCK_SUPERVISOR',
      'VEA'
    )
  ),
  job_title VARCHAR(150),
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  cell_id INTEGER REFERENCES cells(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Farmers Registry
CREATE TABLE IF NOT EXISTS farmers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_code VARCHAR(50) NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  gender VARCHAR(20) NOT NULL DEFAULT 'Not Specified'
    CHECK (gender IN ('Male', 'Female', 'Not Specified', 'Prefer not to say')),
  is_wia_member BOOLEAN NOT NULL DEFAULT FALSE,
  farmer_group VARCHAR(150),
  is_contact_farmer BOOLEAN NOT NULL DEFAULT FALSE,
  zone_id INTEGER NOT NULL REFERENCES zones(id) ON DELETE RESTRICT,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  cell_id INTEGER REFERENCES cells(id) ON DELETE SET NULL,
  village_id INTEGER REFERENCES villages(id) ON DELETE SET NULL,
  village_name_text VARCHAR(150),
  primary_crops TEXT NOT NULL,
  farm_size_hectares NUMERIC(8, 2)
    CHECK (farm_size_hectares IS NULL OR farm_size_hectares >= 0),
  registration_source VARCHAR(30) NOT NULL DEFAULT 'OFFICER_ASSISTED'
    CHECK (registration_source IN ('OFFICER_ASSISTED', 'USSD', 'WEB_PUBLIC')),
  verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
  verification_notes TEXT,
  verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  registered_by UUID REFERENCES users(id) ON DELETE SET NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  client_uuid UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_source VARCHAR(20) NOT NULL DEFAULT 'online'
    CHECK (sync_source IN ('online', 'offline_queue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Extension Visits & Field Follow-ups
CREATE TABLE IF NOT EXISTS extension_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  officer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  zone_id INTEGER NOT NULL REFERENCES zones(id) ON DELETE RESTRICT,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  cell_id INTEGER REFERENCES cells(id) ON DELETE SET NULL,
  visit_date DATE NOT NULL,
  topic VARCHAR(200) NOT NULL,
  observations TEXT NOT NULL,
  recommendations TEXT,
  follow_up_required BOOLEAN NOT NULL DEFAULT FALSE,
  follow_up_date DATE,
  follow_up_completed BOOLEAN NOT NULL DEFAULT FALSE,
  follow_up_notes TEXT,
  client_uuid UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sync_source VARCHAR(20) NOT NULL DEFAULT 'online'
    CHECK (sync_source IN ('online', 'offline_queue')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Farmer Support Queries (Officer or USSD)
CREATE TABLE IF NOT EXISTS farmer_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_ref VARCHAR(50) NOT NULL UNIQUE,
  farmer_id UUID REFERENCES farmers(id) ON DELETE SET NULL,
  farmer_phone VARCHAR(30) NOT NULL,
  farmer_name VARCHAR(150),
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  cell_id INTEGER REFERENCES cells(id) ON DELETE SET NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'OFFICER'
    CHECK (source IN ('OFFICER', 'USSD')),
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
  assigned_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  response_notes TEXT,
  resolved_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Extension Advisories (zone_id NULL = State-wide)
CREATE TABLE IF NOT EXISTS advisories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  topic VARCHAR(120) NOT NULL,
  crop_focus VARCHAR(120),
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  published_by UUID REFERENCES users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Extension Programmes & Field Initiatives (Non-Input)
CREATE TABLE IF NOT EXISTS programmes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(40) NOT NULL
    CHECK (category IN (
      'TRAINING_WORKSHOP',
      'WIA_INITIATIVE',
      'CROP_DEMONSTRATION',
      'ON_FARM_TRIAL',
      'COMMUNITY_OUTREACH'
    )),
  description TEXT,
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  start_date DATE,
  end_date DATE,
  target_participants INTEGER CHECK (target_participants IS NULL OR target_participants >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'PLANNED'
    CHECK (status IN ('PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Programme Enrollments
CREATE TABLE IF NOT EXISTS programme_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  attendance_status VARCHAR(20) NOT NULL DEFAULT 'ENROLLED'
    CHECK (attendance_status IN ('ENROLLED', 'ATTENDED', 'COMPLETED', 'ABSENT')),
  enrolled_by UUID REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (programme_id, farmer_id)
);

-- 13. USSD Session Logs
CREATE TABLE IF NOT EXISTS ussd_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id VARCHAR(120) NOT NULL,
  phone_number VARCHAR(30) NOT NULL,
  service_code VARCHAR(50),
  input_text TEXT,
  response_text TEXT NOT NULL,
  is_terminal BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Security & Operational Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_role VARCHAR(30),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(100),
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blocks_zone_id ON blocks (zone_id);
CREATE INDEX IF NOT EXISTS idx_cells_block_id ON cells (block_id);
CREATE INDEX IF NOT EXISTS idx_villages_cell_id ON villages (cell_id);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_users_zone_id ON users (zone_id);
CREATE INDEX IF NOT EXISTS idx_users_block_id ON users (block_id);
CREATE INDEX IF NOT EXISTS idx_users_cell_id ON users (cell_id);
CREATE INDEX IF NOT EXISTS idx_users_department_id ON users (department_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_farmers_phone_unique ON farmers (phone);
CREATE UNIQUE INDEX IF NOT EXISTS farmers_normalized_phone_name_key
  ON farmers (padp_normalize_phone(phone), padp_normalize_name(full_name));
CREATE INDEX IF NOT EXISTS idx_farmers_zone_id ON farmers (zone_id);
CREATE INDEX IF NOT EXISTS idx_farmers_block_id ON farmers (block_id);
CREATE INDEX IF NOT EXISTS idx_farmers_cell_id ON farmers (cell_id);
CREATE INDEX IF NOT EXISTS idx_farmers_village_id ON farmers (village_id);
CREATE INDEX IF NOT EXISTS idx_farmers_verification_status ON farmers (verification_status);
CREATE INDEX IF NOT EXISTS idx_farmers_registration_source ON farmers (registration_source);
CREATE INDEX IF NOT EXISTS idx_farmers_is_wia_member ON farmers (is_wia_member);

CREATE INDEX IF NOT EXISTS idx_extension_visits_farmer_id ON extension_visits (farmer_id);
CREATE INDEX IF NOT EXISTS idx_extension_visits_officer_id ON extension_visits (officer_id);
CREATE INDEX IF NOT EXISTS idx_extension_visits_zone_id ON extension_visits (zone_id);
CREATE INDEX IF NOT EXISTS idx_extension_visits_visit_date ON extension_visits (visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_extension_visits_follow_up ON extension_visits (follow_up_required, follow_up_completed, follow_up_date);

CREATE INDEX IF NOT EXISTS idx_farmer_queries_farmer_id ON farmer_queries (farmer_id);
CREATE INDEX IF NOT EXISTS idx_farmer_queries_zone_id ON farmer_queries (zone_id);
CREATE INDEX IF NOT EXISTS idx_farmer_queries_status ON farmer_queries (status);
CREATE INDEX IF NOT EXISTS idx_farmer_queries_assigned_officer_id ON farmer_queries (assigned_officer_id);
CREATE INDEX IF NOT EXISTS idx_farmer_queries_created_at ON farmer_queries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_advisories_zone_id ON advisories (zone_id);
CREATE INDEX IF NOT EXISTS idx_advisories_status ON advisories (status);
CREATE INDEX IF NOT EXISTS idx_advisories_published_at ON advisories (published_at DESC);

CREATE INDEX IF NOT EXISTS idx_programmes_zone_id ON programmes (zone_id);
CREATE INDEX IF NOT EXISTS idx_programmes_block_id ON programmes (block_id);
CREATE INDEX IF NOT EXISTS idx_programmes_department_id ON programmes (department_id);
CREATE INDEX IF NOT EXISTS idx_programmes_status ON programmes (status);
CREATE INDEX IF NOT EXISTS idx_programmes_category ON programmes (category);

CREATE INDEX IF NOT EXISTS idx_programme_enrollments_programme_id ON programme_enrollments (programme_id);
CREATE INDEX IF NOT EXISTS idx_programme_enrollments_farmer_id ON programme_enrollments (farmer_id);

CREATE INDEX IF NOT EXISTS idx_ussd_logs_session_id ON ussd_logs (session_id);
CREATE INDEX IF NOT EXISTS idx_ussd_logs_phone_number ON ussd_logs (phone_number);
CREATE INDEX IF NOT EXISTS idx_ussd_logs_created_at ON ussd_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_zone_id ON audit_logs (zone_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);

-- 15. AI Crop Diagnosis Cases (photo metadata only; image bytes are not stored)
CREATE TABLE IF NOT EXISTS ai_diagnosis_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_ref VARCHAR(50) NOT NULL UNIQUE,
  source VARCHAR(20) NOT NULL DEFAULT 'PUBLIC'
    CHECK (source IN ('PUBLIC', 'STAFF')),
  mode VARCHAR(10) NOT NULL DEFAULT 'farmer'
    CHECK (mode IN ('farmer', 'vea')),
  language VARCHAR(5) NOT NULL DEFAULT 'en'
    CHECK (language IN ('en', 'ha')),
  farmer_phone VARCHAR(30),
  farmer_name VARCHAR(150),
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  question TEXT,
  ai_reply TEXT,
  diagnosis_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_mime_type VARCHAR(50),
  image_size_bytes INTEGER CHECK (image_size_bytes IS NULL OR image_size_bytes >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED')),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  assigned_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  review_notes TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Escalated Farmer AI Cases for VEA Review
CREATE TABLE IF NOT EXISTS ai_escalation_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_ref VARCHAR(50) NOT NULL UNIQUE,
  diagnosis_case_id UUID REFERENCES ai_diagnosis_cases(id) ON DELETE SET NULL,
  farmer_phone VARCHAR(30),
  farmer_name VARCHAR(150),
  zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  preferred_language VARCHAR(5) NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'ha')),
  question TEXT NOT NULL,
  ai_response_summary TEXT NOT NULL,
  diagnosis_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'IN_REVIEW', 'RESOLVED')),
  source VARCHAR(20) NOT NULL DEFAULT 'PUBLIC_AI'
    CHECK (source IN ('PUBLIC_AI', 'STAFF_AI')),
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  assigned_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  review_notes TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_diagnosis_cases_status ON ai_diagnosis_cases (status);
CREATE INDEX IF NOT EXISTS idx_ai_diagnosis_cases_zone_id ON ai_diagnosis_cases (zone_id);
CREATE INDEX IF NOT EXISTS idx_ai_diagnosis_cases_created_at ON ai_diagnosis_cases (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_diagnosis_cases_phone ON ai_diagnosis_cases (farmer_phone);

CREATE INDEX IF NOT EXISTS idx_ai_escalation_cases_status ON ai_escalation_cases (status);
CREATE INDEX IF NOT EXISTS idx_ai_escalation_cases_zone_id ON ai_escalation_cases (zone_id);
CREATE INDEX IF NOT EXISTS idx_ai_escalation_cases_block_id ON ai_escalation_cases (block_id);
CREATE INDEX IF NOT EXISTS idx_ai_escalation_cases_created_at ON ai_escalation_cases (created_at DESC);

-- 17. Public News & Updates (published items appear on the institutional website)
CREATE TABLE IF NOT EXISTS news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'ANNOUNCEMENTS',
  zone VARCHAR(160),
  summary TEXT,
  content TEXT NOT NULL,
  cover_image_url VARCHAR(500),
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'PUBLISHED')),
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  author_name VARCHAR(150),
  author_title VARCHAR(150),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_news_status ON news (status);
CREATE INDEX IF NOT EXISTS idx_news_published_at ON news (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_created_at ON news (created_at DESC);
