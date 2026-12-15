import { query } from '../config/db.js';
import { NEWS_SEED_ARTICLES } from '../data/newsSeed.js';

let readyPromise = null;

async function ensureTable() {
  await query(`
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
  `);
}

async function seedIfEmpty() {
  const countRes = await query('SELECT COUNT(*)::int AS count FROM news;');
  if (countRes.rows[0]?.count > 0) {
    return 0;
  }

  const pmRes = await query(
    `SELECT id FROM users WHERE role IN ('PM', 'HQ_ADMIN', 'PROGRAMME_MANAGER')
     ORDER BY created_at ASC LIMIT 1`,
  );
  const authorId = pmRes.rows[0]?.id ?? null;

  for (const article of NEWS_SEED_ARTICLES) {
    await query(
      `INSERT INTO news (
         title, category, zone, summary, content, cover_image_url,
         status, author_id, author_name, author_title, published_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'PUBLISHED', $7, $8, $9, $10)`,
      [
        article.title,
        article.category,
        article.zone ?? null,
        article.summary ?? null,
        article.content,
        article.coverImageUrl ?? null,
        authorId,
        article.authorName ?? null,
        article.authorTitle ?? null,
        article.publishedAt ?? new Date().toISOString(),
      ],
    );
  }

  return NEWS_SEED_ARTICLES.length;
}

/**
 * Creates the news table when it is missing and seeds the public website's
 * existing articles the first time the table is empty. Idempotent and safe to
 * call on every server start and after `npm run db:setup`.
 */
export async function ensureNewsReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      try {
        await ensureTable();
        const seeded = await seedIfEmpty();
        if (seeded > 0) {
          console.log(`Seeded ${seeded} public News & Updates articles.`);
        }
        return seeded;
      } catch (error) {
        readyPromise = null;
        console.error('News & Updates bootstrap skipped:', error.message);
        return 0;
      }
    })();
  }
  return readyPromise;
}

export default ensureNewsReady;
