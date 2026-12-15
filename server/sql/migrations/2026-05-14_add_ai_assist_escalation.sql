-- PADP AI (Issue #1 Part A): AI diagnosis + escalation case tables
-- Safe/idempotent migration for existing databases.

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
