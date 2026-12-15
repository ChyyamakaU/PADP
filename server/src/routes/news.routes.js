import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../config/db.js';
import { authenticate, requireLevels } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { createHttpError } from '../utils/scope.js';

const router = Router();

const uuidSchema = z.string().uuid();
const NEWS_STATUSES = ['DRAFT', 'PUBLISHED'];
const newsStatusSchema = z.enum(NEWS_STATUSES);
const optionalText = (max) => z.union([z.string().trim().max(max), z.null()]).optional();

/**
 * Accepts both the camelCase field names used by the staff portal and the
 * snake_case aliases used elsewhere in the API.
 */
function normalizeNewsPayload(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  const body = { ...raw };
  if (body.coverImageUrl === undefined && body.cover_image_url !== undefined) {
    body.coverImageUrl = body.cover_image_url;
  }
  if (body.publishedAt === undefined && body.published_at !== undefined) {
    body.publishedAt = body.published_at;
  }
  return body;
}

const createNewsSchema = z.preprocess(
  normalizeNewsPayload,
  z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
    category: z.string().trim().min(2).max(80).optional().default('ANNOUNCEMENTS'),
    zone: optionalText(160),
    summary: optionalText(2000),
    content: z.string().trim().min(1, 'Content is required').max(20000),
    coverImageUrl: optionalText(500),
    status: newsStatusSchema.optional().default('DRAFT'),
    publishedAt: z.union([z.string(), z.null()]).optional(),
  }),
);

const updateNewsSchema = z.preprocess(
  normalizeNewsPayload,
  z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    zone: optionalText(160),
    summary: optionalText(2000),
    content: z.string().trim().min(1).max(20000).optional(),
    coverImageUrl: optionalText(500),
    status: newsStatusSchema.optional(),
    publishedAt: z.union([z.string(), z.null()]).optional(),
  }),
);

function parsePublishedAt(value) {
  if (value === undefined || value === null || value === '') return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw createHttpError(400, 'publishedAt must be a valid date');
  }
  return parsed.toISOString();
}

function serializeNews(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    zone: row.zone,
    summary: row.summary,
    content: row.content,
    coverImageUrl: row.cover_image_url,
    status: row.status,
    authorId: row.author_id,
    authorName: row.author_name,
    authorTitle: row.author_title,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ---------------- PUBLIC FEED ----------------

/**
 * GET /api/news
 * Public: only PUBLISHED articles, newest first.
 */
router.get('/', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT *
       FROM news
       WHERE status = 'PUBLISHED'
       ORDER BY COALESCE(published_at, created_at) DESC, created_at DESC`,
    );

    return res.json({ news: result.rows.map(serializeNews), total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

// ---------------- LEVEL 1 HQ ADMIN ----------------

/**
 * GET /api/news/all
 * Level 1 HQ Admin: PUBLISHED + DRAFT articles.
 */
router.get('/all', authenticate, requireLevels(1), async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT *
       FROM news
       WHERE status IN ('PUBLISHED', 'DRAFT')
       ORDER BY COALESCE(published_at, created_at) DESC, created_at DESC`,
    );

    return res.json({ news: result.rows.map(serializeNews), total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

router.post('/', authenticate, requireLevels(1), validateBody(createNewsSchema), async (req, res, next) => {
  try {
    const body = req.body;
    const publishedAt =
      body.publishedAt !== undefined
        ? parsePublishedAt(body.publishedAt)
        : body.status === 'PUBLISHED'
          ? new Date().toISOString()
          : null;

    const created = await withTransaction(async (client) => {
      const insertRes = await client.query(
        `INSERT INTO news (
           title, category, zone, summary, content, cover_image_url,
           status, author_id, author_name, author_title, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          body.title,
          body.category,
          body.zone ?? null,
          body.summary ?? null,
          body.content,
          body.coverImageUrl ?? null,
          body.status,
          req.user.id,
          req.user.full_name ?? null,
          req.user.job_title ?? null,
          publishedAt,
        ],
      );

      const row = insertRes.rows[0];
      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'NEWS_CREATED',
          entityType: 'NEWS',
          entityId: row.id,
          metadata: {
            title: row.title,
            category: row.category,
            status: row.status,
          },
          ipAddress: getClientIp(req),
        },
        client,
      );

      return row;
    });

    return res.status(201).json({ news: serializeNews(created) });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', authenticate, requireLevels(1), validateBody(updateNewsSchema), async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid news ID format' });
    }
    const newsId = idCheck.data;
    const body = req.body;

    const updated = await withTransaction(async (client) => {
      const existingRes = await client.query('SELECT * FROM news WHERE id = $1 LIMIT 1', [newsId]);
      if (existingRes.rowCount === 0) {
        throw createHttpError(404, 'News article not found');
      }
      const existing = existingRes.rows[0];

      const nextStatus = body.status ?? existing.status;
      let nextPublishedAt;
      if (body.publishedAt !== undefined) {
        nextPublishedAt = parsePublishedAt(body.publishedAt);
      } else if (nextStatus === 'PUBLISHED' && !existing.published_at) {
        nextPublishedAt = new Date().toISOString();
      } else if (nextStatus === 'DRAFT' && existing.status === 'PUBLISHED') {
        nextPublishedAt = null;
      } else {
        nextPublishedAt = existing.published_at;
      }

      const next = {
        title: body.title ?? existing.title,
        category: body.category ?? existing.category,
        zone: body.zone !== undefined ? body.zone : existing.zone,
        summary: body.summary !== undefined ? body.summary : existing.summary,
        content: body.content ?? existing.content,
        cover_image_url:
          body.coverImageUrl !== undefined ? body.coverImageUrl : existing.cover_image_url,
        status: nextStatus,
        published_at: nextPublishedAt,
      };

      const changedFields = Object.entries(next)
        .filter(([column, value]) => {
          const previous = existing[column];
          if (value instanceof Date || previous instanceof Date) {
            return String(value) !== String(previous);
          }
          return (value ?? null) !== (previous ?? null);
        })
        .map(([column]) => column);

      const updateRes = await client.query(
        `UPDATE news
         SET title = $1,
             category = $2,
             zone = $3,
             summary = $4,
             content = $5,
             cover_image_url = $6,
             status = $7,
             published_at = $8,
             updated_at = NOW()
         WHERE id = $9
         RETURNING *`,
        [
          next.title,
          next.category,
          next.zone,
          next.summary,
          next.content,
          next.cover_image_url,
          next.status,
          next.published_at,
          newsId,
        ],
      );

      const row = updateRes.rows[0];
      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'NEWS_UPDATED',
          entityType: 'NEWS',
          entityId: newsId,
          metadata: {
            title: row.title,
            previous_status: existing.status,
            status: row.status,
            changed_fields: changedFields,
          },
          ipAddress: getClientIp(req),
        },
        client,
      );

      return row;
    });

    return res.json({ news: serializeNews(updated) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', authenticate, requireLevels(1), async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid news ID format' });
    }
    const newsId = idCheck.data;

    await withTransaction(async (client) => {
      const existingRes = await client.query('SELECT * FROM news WHERE id = $1 LIMIT 1', [newsId]);
      if (existingRes.rowCount === 0) {
        throw createHttpError(404, 'News article not found');
      }
      const existing = existingRes.rows[0];

      await client.query('DELETE FROM news WHERE id = $1', [newsId]);

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'NEWS_DELETED',
          entityType: 'NEWS',
          entityId: newsId,
          metadata: {
            title: existing.title,
            category: existing.category,
            status: existing.status,
          },
          ipAddress: getClientIp(req),
        },
        client,
      );
    });

    return res.json({ success: true, id: newsId });
  } catch (error) {
    return next(error);
  }
});

export default router;
