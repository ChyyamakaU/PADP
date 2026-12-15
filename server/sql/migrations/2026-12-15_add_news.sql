-- PADP News & Updates publishing
-- Adds the news table used by the Level 1 HQ Admin "News & Updates" tab
-- and by the public website's News & Updates section.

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
