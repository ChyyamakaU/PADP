import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../config/db.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { generateQueryRef, normalizeNigerianPhone } from '../utils/codes.js';
import {
  applyGeoScope,
  assertRecordInGeoScope,
  createHttpError,
  validateHierarchyAndScope,
} from '../utils/scope.js';

const router = Router();

const uuidSchema = z.string().uuid();
const optionalId = z.union([z.coerce.number().int().positive(), z.null()]).optional();
const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format');

const createVisitSchema = z.object({
  farmer_id: z.string().uuid('Valid farmer_id is required'),
  visit_date: isoDateSchema,
  topic: z.string().trim().min(2).max(200),
  observations: z.string().trim().min(3).max(4000),
  recommendations: z.string().trim().max(4000).optional().nullable(),
  follow_up_required: z.boolean().optional().default(false),
  follow_up_date: z.union([isoDateSchema, z.null(), z.literal('')]).optional(),
});

const followUpSchema = z.object({
  follow_up_completed: z.boolean().optional().default(true),
  follow_up_notes: z.string().trim().max(2000).optional().nullable(),
});

const createQuerySchema = z.object({
  farmer_id: z.union([z.string().uuid(), z.null()]).optional(),
  farmer_phone: z.string().trim().max(30).optional().nullable(),
  farmer_name: z.string().trim().max(150).optional().nullable(),
  zone_id: optionalId,
  block_id: optionalId,
  cell_id: optionalId,
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(3).max(4000),
  assigned_officer_id: z.union([z.string().uuid(), z.null()]).optional(),
});

const updateQuerySchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']).optional(),
  response_notes: z.string().trim().max(4000).optional().nullable(),
  assigned_officer_id: z.union([z.string().uuid(), z.null()]).optional(),
});

const createAdvisorySchema = z.object({
  title: z.string().trim().min(3).max(200),
  topic: z.string().trim().min(2).max(120),
  crop_focus: z.string().trim().max(120).optional().nullable(),
  zone_id: optionalId,
  body: z.string().trim().min(10).max(6000),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional().default('PUBLISHED'),
});

// ---------------- EXTENSION VISITS ----------------

router.get('/visits', authenticate, async (req, res, next) => {
  try {
    const params = [];
    const conditions = [];

    applyGeoScope(req.user, 'ev', params, conditions);

    if (typeof req.query.farmer_id === 'string' && uuidSchema.safeParse(req.query.farmer_id).success) {
      params.push(req.query.farmer_id);
      conditions.push(`ev.farmer_id = $${params.length}`);
    }

    if (req.query.follow_up_pending === 'true') {
      conditions.push('ev.follow_up_required = TRUE AND ev.follow_up_completed = FALSE');
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT
         ev.id,
         ev.farmer_id,
         f.farmer_code,
         f.full_name AS farmer_name,
         f.phone AS farmer_phone,
         ev.officer_id,
         u.full_name AS officer_name,
         ev.zone_id,
         z.name AS zone_name,
         ev.block_id,
         b.name AS block_name,
         ev.cell_id,
         c.name AS cell_name,
         ev.visit_date,
         ev.topic,
         ev.observations,
         ev.recommendations,
         ev.follow_up_required,
         ev.follow_up_date,
         ev.follow_up_completed,
         ev.follow_up_notes,
         ev.created_at,
         ev.updated_at
       FROM extension_visits ev
       JOIN farmers f ON f.id = ev.farmer_id
       JOIN users u ON u.id = ev.officer_id
       JOIN zones z ON z.id = ev.zone_id
       LEFT JOIN blocks b ON b.id = ev.block_id
       LEFT JOIN cells c ON c.id = ev.cell_id
       ${whereClause}
       ORDER BY ev.visit_date DESC, ev.created_at DESC`,
      params,
    );

    return res.json({ visits: result.rows, total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

router.post('/visits', authenticate, validateBody(createVisitSchema), async (req, res, next) => {
  try {
    const {
      farmer_id,
      visit_date,
      topic,
      observations,
      recommendations,
      follow_up_required,
      follow_up_date,
    } = req.body;

    const cleanFollowUpDate = follow_up_required && follow_up_date ? follow_up_date : null;

    const visit = await withTransaction(async (client) => {
      const farmerRes = await client.query(
        `SELECT id, farmer_code, full_name, zone_id, block_id, cell_id
         FROM farmers
         WHERE id = $1
         LIMIT 1`,
        [farmer_id],
      );

      if (farmerRes.rowCount === 0) {
        throw createHttpError(404, 'Farmer not found');
      }

      const farmer = farmerRes.rows[0];
      assertRecordInGeoScope(req.user, farmer, 'farmer');

      const insertRes = await client.query(
        `INSERT INTO extension_visits (
           farmer_id, officer_id, zone_id, block_id, cell_id, visit_date,
           topic, observations, recommendations,
           follow_up_required, follow_up_date, follow_up_completed
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, FALSE)
         RETURNING id`,
        [
          farmer.id,
          req.user.id,
          farmer.zone_id,
          farmer.block_id,
          farmer.cell_id,
          visit_date,
          topic,
          observations,
          recommendations ?? null,
          follow_up_required,
          cleanFollowUpDate,
        ],
      );

      const newId = insertRes.rows[0].id;
      const fullRes = await client.query(
        `SELECT
           ev.*,
           f.farmer_code,
           f.full_name AS farmer_name,
           u.full_name AS officer_name,
           z.name AS zone_name,
           b.name AS block_name,
           c.name AS cell_name
         FROM extension_visits ev
         JOIN farmers f ON f.id = ev.farmer_id
         JOIN users u ON u.id = ev.officer_id
         JOIN zones z ON z.id = ev.zone_id
         LEFT JOIN blocks b ON b.id = ev.block_id
         LEFT JOIN cells c ON c.id = ev.cell_id
         WHERE ev.id = $1`,
        [newId],
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'EXTENSION_VISIT_LOGGED',
          entityType: 'EXTENSION_VISIT',
          entityId: newId,
          zoneId: farmer.zone_id,
          metadata: {
            farmer_id: farmer.id,
            farmer_code: farmer.farmer_code,
            visit_date,
            topic,
            follow_up_required,
          },
          ipAddress: getClientIp(req),
        },
        client,
      );

      return fullRes.rows[0];
    });

    return res.status(201).json({ visit });
  } catch (error) {
    return next(error);
  }
});

router.patch(
  '/visits/:id/follow-up',
  authenticate,
  validateBody(followUpSchema),
  async (req, res, next) => {
    try {
      const idCheck = uuidSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        return res.status(400).json({ error: 'Invalid visit ID format' });
      }
      const visitId = idCheck.data;
      const { follow_up_completed, follow_up_notes } = req.body;

      const updatedVisit = await withTransaction(async (client) => {
        const existingRes = await client.query(
          'SELECT id, officer_id, zone_id, block_id, cell_id FROM extension_visits WHERE id = $1 LIMIT 1',
          [visitId],
        );
        if (existingRes.rowCount === 0) {
          throw createHttpError(404, 'Extension visit not found');
        }

        const existing = existingRes.rows[0];
        assertRecordInGeoScope(req.user, existing, 'extension visit', {
          ownerId: existing.officer_id,
        });

        const updateRes = await client.query(
          `UPDATE extension_visits
           SET follow_up_completed = $1,
               follow_up_notes = $2,
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [follow_up_completed, follow_up_notes ?? null, visitId],
        );

        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'EXTENSION_FOLLOW_UP_UPDATED',
            entityType: 'EXTENSION_VISIT',
            entityId: visitId,
            zoneId: existing.zone_id,
            metadata: { follow_up_completed },
            ipAddress: getClientIp(req),
          },
          client,
        );

        return updateRes.rows[0];
      });

      return res.json({ visit: updatedVisit });
    } catch (error) {
      return next(error);
    }
  },
);

// ---------------- FARMER SUPPORT QUERIES ----------------

router.get('/queries', authenticate, async (req, res, next) => {
  try {
    const params = [];
    const conditions = [];

    applyGeoScope(req.user, 'fq', params, conditions);

    if (typeof req.query.status === 'string' && ['OPEN', 'IN_PROGRESS', 'RESOLVED'].includes(req.query.status.toUpperCase())) {
      params.push(req.query.status.toUpperCase());
      conditions.push(`fq.status = $${params.length}`);
    }

    if (typeof req.query.source === 'string' && ['OFFICER', 'USSD'].includes(req.query.source.toUpperCase())) {
      params.push(req.query.source.toUpperCase());
      conditions.push(`fq.source = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT
         fq.id,
         fq.query_ref,
         fq.farmer_id,
         f.farmer_code,
         fq.farmer_phone,
         fq.farmer_name,
         fq.zone_id,
         z.name AS zone_name,
         fq.block_id,
         b.name AS block_name,
         fq.cell_id,
         c.name AS cell_name,
         fq.category,
         fq.description,
         fq.source,
         fq.status,
         fq.assigned_officer_id,
         ao.full_name AS assigned_officer_name,
         fq.response_notes,
         fq.resolved_at,
         fq.created_by,
         cu.full_name AS created_by_name,
         fq.created_at,
         fq.updated_at
       FROM farmer_queries fq
       LEFT JOIN farmers f ON f.id = fq.farmer_id
       LEFT JOIN zones z ON z.id = fq.zone_id
       LEFT JOIN blocks b ON b.id = fq.block_id
       LEFT JOIN cells c ON c.id = fq.cell_id
       LEFT JOIN users ao ON ao.id = fq.assigned_officer_id
       LEFT JOIN users cu ON cu.id = fq.created_by
       ${whereClause}
       ORDER BY
         CASE fq.status
           WHEN 'OPEN' THEN 0
           WHEN 'IN_PROGRESS' THEN 1
           ELSE 2
         END ASC,
         fq.created_at DESC`,
      params,
    );

    return res.json({ queries: result.rows, total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

router.post('/queries', authenticate, validateBody(createQuerySchema), async (req, res, next) => {
  try {
    const body = req.body;

    const createdQuery = await withTransaction(async (client) => {
      let farmerId = body.farmer_id ?? null;
      let farmerPhone = body.farmer_phone ? normalizeNigerianPhone(body.farmer_phone) : '';
      let farmerName = body.farmer_name ?? null;
      let zoneId = body.zone_id ?? (req.user.role !== 'PM' ? req.user.zone_id : null);
      let blockId = body.block_id ?? (req.user.role === 'FIELD_OFFICER' ? req.user.block_id : null);
      let cellId = body.cell_id ?? (req.user.role === 'FIELD_OFFICER' ? req.user.cell_id : null);

      if (farmerId) {
        const farmerRes = await client.query(
          'SELECT id, full_name, phone, zone_id, block_id, cell_id FROM farmers WHERE id = $1 LIMIT 1',
          [farmerId],
        );
        if (farmerRes.rowCount === 0) {
          throw createHttpError(404, 'Linked farmer not found');
        }
        const farmer = farmerRes.rows[0];
        assertRecordInGeoScope(req.user, farmer, 'farmer');
        farmerPhone = farmerPhone || farmer.phone;
        farmerName = farmerName || farmer.full_name;
        zoneId = farmer.zone_id;
        blockId = farmer.block_id;
        cellId = farmer.cell_id;
      } else {
        if (!farmerPhone || farmerPhone.length < 10) {
          throw createHttpError(400, 'farmer_phone is required when farmer_id is not supplied');
        }
        if (!zoneId) {
          throw createHttpError(400, 'zone_id is required');
        }
        const geo = await validateHierarchyAndScope(client, req.user, {
          zone_id: zoneId,
          block_id: blockId,
          cell_id: cellId,
        });
        zoneId = geo.zone_id;
        blockId = geo.block_id;
        cellId = geo.cell_id;
      }

      if (body.assigned_officer_id) {
        const officerRes = await client.query(
          'SELECT id, zone_id FROM users WHERE id = $1 AND is_active = TRUE LIMIT 1',
          [body.assigned_officer_id],
        );
        if (officerRes.rowCount === 0) {
          throw createHttpError(400, 'Assigned officer does not exist or is inactive');
        }
      }

      let queryRef = generateQueryRef();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const refCheck = await client.query(
          'SELECT 1 FROM farmer_queries WHERE query_ref = $1 LIMIT 1',
          [queryRef],
        );
        if (refCheck.rowCount === 0) break;
        queryRef = generateQueryRef();
      }

      const insertRes = await client.query(
        `INSERT INTO farmer_queries (
           query_ref, farmer_id, farmer_phone, farmer_name,
           zone_id, block_id, cell_id, category, description,
           source, status, assigned_officer_id, created_by
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'OFFICER', 'OPEN', $10, $11)
         RETURNING *`,
        [
          queryRef,
          farmerId,
          farmerPhone,
          farmerName,
          zoneId,
          blockId,
          cellId,
          body.category,
          body.description,
          body.assigned_officer_id ?? null,
          req.user.id,
        ],
      );

      const created = insertRes.rows[0];
      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'FARMER_QUERY_CREATED',
          entityType: 'FARMER_QUERY',
          entityId: created.id,
          zoneId: created.zone_id,
          metadata: { query_ref: created.query_ref, category: created.category, source: 'OFFICER' },
          ipAddress: getClientIp(req),
        },
        client,
      );

      return created;
    });

    return res.status(201).json({ query: createdQuery });
  } catch (error) {
    return next(error);
  }
});

router.patch('/queries/:id', authenticate, validateBody(updateQuerySchema), async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid query ID format' });
    }
    const queryId = idCheck.data;
    const { status, response_notes, assigned_officer_id } = req.body;

    const updatedQuery = await withTransaction(async (client) => {
      const existingRes = await client.query(
        'SELECT * FROM farmer_queries WHERE id = $1 LIMIT 1',
        [queryId],
      );
      if (existingRes.rowCount === 0) {
        throw createHttpError(404, 'Farmer query not found');
      }

      const existing = existingRes.rows[0];
      assertRecordInGeoScope(req.user, existing, 'farmer query');

      const nextStatus = status ?? existing.status;
      const nextNotes = response_notes !== undefined ? response_notes : existing.response_notes;
      const nextAssigned =
        assigned_officer_id !== undefined ? assigned_officer_id : existing.assigned_officer_id;

      if (nextAssigned) {
        const officerRes = await client.query(
          'SELECT id, zone_id FROM users WHERE id = $1 AND is_active = TRUE LIMIT 1',
          [nextAssigned],
        );
        if (officerRes.rowCount === 0) {
          throw createHttpError(400, 'Assigned officer does not exist or is inactive');
        }
      }

      const resolvedAt =
        nextStatus === 'RESOLVED'
          ? existing.resolved_at || new Date().toISOString()
          : null;

      const updateRes = await client.query(
        `UPDATE farmer_queries
         SET status = $1,
             response_notes = $2,
             assigned_officer_id = $3,
             resolved_at = $4,
             updated_at = NOW()
         WHERE id = $5
         RETURNING *`,
        [nextStatus, nextNotes, nextAssigned, resolvedAt, queryId],
      );

      const updated = updateRes.rows[0];
      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'FARMER_QUERY_UPDATED',
          entityType: 'FARMER_QUERY',
          entityId: updated.id,
          zoneId: updated.zone_id,
          metadata: {
            query_ref: updated.query_ref,
            previous_status: existing.status,
            status: updated.status,
          },
          ipAddress: getClientIp(req),
        },
        client,
      );

      return updated;
    });

    return res.json({ query: updatedQuery });
  } catch (error) {
    return next(error);
  }
});

// ---------------- ADVISORIES ----------------

router.get('/advisories', authenticate, async (req, res, next) => {
  try {
    const params = [];
    const conditions = [];

    if (req.user.role !== 'PM') {
      if (req.user.zone_id) {
        params.push(req.user.zone_id);
        conditions.push(`(a.zone_id IS NULL OR a.zone_id = $${params.length})`);
      } else {
        conditions.push('a.zone_id IS NULL');
      }
    }

    if (typeof req.query.status === 'string' && ['DRAFT', 'PUBLISHED', 'ARCHIVED'].includes(req.query.status.toUpperCase())) {
      params.push(req.query.status.toUpperCase());
      conditions.push(`a.status = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT
         a.id,
         a.title,
         a.topic,
         a.crop_focus,
         a.zone_id,
         COALESCE(z.name, 'State-wide') AS zone_name,
         a.body,
         a.status,
         a.published_by,
         u.full_name AS published_by_name,
         u.job_title AS published_by_title,
         a.published_at,
         a.created_at,
         a.updated_at
       FROM advisories a
       LEFT JOIN zones z ON z.id = a.zone_id
       LEFT JOIN users u ON u.id = a.published_by
       ${whereClause}
       ORDER BY COALESCE(a.published_at, a.created_at) DESC`,
      params,
    );

    return res.json({ advisories: result.rows, total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/advisories',
  authenticate,
  requireRoles('PM', 'ZONAL_SUPERVISOR'),
  validateBody(createAdvisorySchema),
  async (req, res, next) => {
    try {
      const { title, topic, crop_focus, zone_id, body, status } = req.body;

      let targetZoneId = zone_id ?? null;

      if (req.user.role === 'ZONAL_SUPERVISOR') {
        if (!req.user.zone_id) {
          return res.status(403).json({ error: 'Your account is not assigned to a zone' });
        }
        if (zone_id !== undefined && zone_id !== null && Number(zone_id) !== Number(req.user.zone_id)) {
          return res.status(403).json({
            error: 'Access denied: Zonal Supervisors can only publish advisories for their assigned zone',
          });
        }
        targetZoneId = req.user.zone_id;
      } else if (targetZoneId !== null) {
        await validateHierarchyAndScope(null, req.user, { zone_id: targetZoneId });
      }

      const publishedBy = status === 'PUBLISHED' ? req.user.id : null;
      const publishedAt = status === 'PUBLISHED' ? new Date().toISOString() : null;

      const result = await query(
        `INSERT INTO advisories (
           title, topic, crop_focus, zone_id, body, status, published_by, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          title,
          topic,
          crop_focus ?? null,
          targetZoneId,
          body,
          status,
          publishedBy,
          publishedAt,
        ],
      );

      const advisory = result.rows[0];
      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'ADVISORY_CREATED',
        entityType: 'ADVISORY',
        entityId: advisory.id,
        zoneId: advisory.zone_id,
        metadata: { title: advisory.title, status: advisory.status },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({ advisory });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
