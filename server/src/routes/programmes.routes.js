import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../config/db.js';
import { authenticate, requireLevels } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { generateProgrammeCode } from '../utils/codes.js';
import { isLevel } from '../utils/roles.js';
import {
  applyGeoScope,
  assertRecordInGeoScope,
  createHttpError,
  validateHierarchyAndScope,
} from '../utils/scope.js';

const router = Router();

const uuidSchema = z.string().uuid();
const optionalId = z.union([z.coerce.number().int().positive(), z.null()]).optional();
const optionalDate = z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null(), z.literal('')]).optional();

const createProgrammeSchema = z.object({
  title: z.string().trim().min(3).max(200),
  category: z.enum([
    'TRAINING_WORKSHOP',
    'WIA_INITIATIVE',
    'CROP_DEMONSTRATION',
    'ON_FARM_TRIAL',
    'COMMUNITY_OUTREACH',
  ]),
  description: z.string().trim().max(4000).optional().nullable(),
  zone_id: optionalId,
  block_id: optionalId,
  department_id: optionalId,
  start_date: optionalDate,
  end_date: optionalDate,
  target_participants: z.union([z.coerce.number().int().min(0), z.null()]).optional(),
  status: z.enum(['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional().default('PLANNED'),
});

const enrollFarmerSchema = z.object({
  farmer_id: z.string().uuid('Valid farmer_id is required'),
  attendance_status: z
    .enum(['ENROLLED', 'ATTENDED', 'COMPLETED', 'ABSENT'])
    .optional()
    .default('ENROLLED'),
  notes: z.string().trim().max(1000).optional().nullable(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const params = [];
    const progConditions = [];
    const farmerScopeConditions = [];

    if (!isLevel(req.user, 1)) {
      if (req.user.zone_id) {
        params.push(req.user.zone_id);
        const zIdx = `$${params.length}`;
        if (isLevel(req.user, 3, 4) && req.user.block_id) {
          params.push(req.user.block_id);
          const bIdx = `$${params.length}`;
          progConditions.push(
            `(p.zone_id IS NULL OR (p.zone_id = ${zIdx} AND (p.block_id IS NULL OR p.block_id = ${bIdx})))`,
          );
        } else {
          progConditions.push(`(p.zone_id IS NULL OR p.zone_id = ${zIdx})`);
        }
      } else {
        progConditions.push('p.zone_id IS NULL');
      }
      applyGeoScope(req.user, 'f', params, farmerScopeConditions);
    }

    if (typeof req.query.status === 'string' && ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'].includes(req.query.status.toUpperCase())) {
      params.push(req.query.status.toUpperCase());
      progConditions.push(`p.status = $${params.length}`);
    }

    if (
      typeof req.query.category === 'string' &&
      ['TRAINING_WORKSHOP', 'WIA_INITIATIVE', 'CROP_DEMONSTRATION', 'ON_FARM_TRIAL', 'COMMUNITY_OUTREACH'].includes(
        req.query.category.toUpperCase(),
      )
    ) {
      params.push(req.query.category.toUpperCase());
      progConditions.push(`p.category = $${params.length}`);
    }

    const whereClause = progConditions.length ? `WHERE ${progConditions.join(' AND ')}` : '';
    const enrollmentJoinExtra = farmerScopeConditions.length
      ? `AND ${farmerScopeConditions.join(' AND ')}`
      : '';

    const result = await query(
      `SELECT
         p.id,
         p.code,
         p.title,
         p.category,
         p.description,
         p.zone_id,
         COALESCE(z.name, 'State-wide') AS zone_name,
         p.block_id,
         b.name AS block_name,
         p.department_id,
         d.name AS department_name,
         p.start_date,
         p.end_date,
         p.target_participants,
         p.status,
         p.created_by,
         u.full_name AS created_by_name,
         p.created_at,
         p.updated_at,
         COUNT(pe.id) FILTER (WHERE f.id IS NOT NULL)::int AS enrolled_count,
         COUNT(pe.id) FILTER (WHERE f.id IS NOT NULL AND pe.attendance_status IN ('ATTENDED', 'COMPLETED'))::int AS attended_count
       FROM programmes p
       LEFT JOIN zones z ON z.id = p.zone_id
       LEFT JOIN blocks b ON b.id = p.block_id
       LEFT JOIN departments d ON d.id = p.department_id
       LEFT JOIN users u ON u.id = p.created_by
       LEFT JOIN programme_enrollments pe ON pe.programme_id = p.id
       LEFT JOIN farmers f ON f.id = pe.farmer_id ${enrollmentJoinExtra}
       ${whereClause}
       GROUP BY p.id, z.name, b.name, d.name, u.full_name
       ORDER BY p.created_at DESC`,
      params,
    );

    return res.json({ programmes: result.rows, total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/',
  authenticate,
  requireLevels(1, 2),
  validateBody(createProgrammeSchema),
  async (req, res, next) => {
    try {
      const body = req.body;

      let targetZoneId = body.zone_id ?? null;
      if (isLevel(req.user, 2)) {
        if (!req.user.zone_id) {
          return res.status(403).json({ error: 'Your account is not assigned to a zone' });
        }
        if (body.zone_id !== undefined && body.zone_id !== null && Number(body.zone_id) !== Number(req.user.zone_id)) {
          return res.status(403).json({
            error: 'Access denied: Zonal Managers can only create programmes in their assigned zone',
          });
        }
        targetZoneId = req.user.zone_id;
      }

      const programme = await withTransaction(async (client) => {
        const geo = await validateHierarchyAndScope(client, req.user, {
          zone_id: targetZoneId,
          block_id: body.block_id ?? null,
        });

        if (body.department_id) {
          const deptRes = await client.query('SELECT id FROM departments WHERE id = $1', [
            body.department_id,
          ]);
          if (deptRes.rowCount === 0) {
            throw createHttpError(400, 'Selected department does not exist');
          }
        }

        let code = generateProgrammeCode();
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const codeCheck = await client.query('SELECT 1 FROM programmes WHERE code = $1 LIMIT 1', [
            code,
          ]);
          if (codeCheck.rowCount === 0) break;
          code = generateProgrammeCode();
        }

        const insertRes = await client.query(
          `INSERT INTO programmes (
             code, title, category, description, zone_id, block_id, department_id,
             start_date, end_date, target_participants, status, created_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           RETURNING *`,
          [
            code,
            body.title,
            body.category,
            body.description ?? null,
            geo.zone_id,
            geo.block_id,
            body.department_id ?? null,
            body.start_date || null,
            body.end_date || null,
            body.target_participants ?? null,
            body.status,
            req.user.id,
          ],
        );

        const created = insertRes.rows[0];
        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'PROGRAMME_CREATED',
            entityType: 'PROGRAMME',
            entityId: created.id,
            zoneId: created.zone_id,
            metadata: { code: created.code, title: created.title, category: created.category },
            ipAddress: getClientIp(req),
          },
          client,
        );

        return created;
      });

      return res.status(201).json({ programme });
    } catch (error) {
      return next(error);
    }
  },
);

router.get('/:id/enrollments', authenticate, async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid programme ID format' });
    }
    const programmeId = idCheck.data;

    const progRes = await query(
      `SELECT p.*, COALESCE(z.name, 'State-wide') AS zone_name
       FROM programmes p
       LEFT JOIN zones z ON z.id = p.zone_id
       WHERE p.id = $1
       LIMIT 1`,
      [programmeId],
    );

    if (progRes.rowCount === 0) {
      return res.status(404).json({ error: 'Programme not found' });
    }

    const programme = progRes.rows[0];
    if (
      !isLevel(req.user, 1) &&
      programme.zone_id !== null &&
      Number(programme.zone_id) !== Number(req.user.zone_id)
    ) {
      return res.status(403).json({ error: 'Access denied: programme is outside your assigned zone' });
    }
    if (
      isLevel(req.user, 3, 4) &&
      programme.block_id !== null &&
      Number(programme.block_id) !== Number(req.user.block_id)
    ) {
      return res.status(403).json({ error: 'Access denied: programme is outside your assigned block' });
    }

    const params = [programmeId];
    const conditions = ['pe.programme_id = $1'];
    applyGeoScope(req.user, 'f', params, conditions);

    const enrollmentsRes = await query(
      `SELECT
         pe.id,
         pe.programme_id,
         pe.farmer_id,
         f.farmer_code,
         f.full_name AS farmer_name,
         f.phone AS farmer_phone,
         f.gender,
         f.is_wia_member,
         f.zone_id,
         z.name AS zone_name,
         f.block_id,
         b.name AS block_name,
         f.cell_id,
         c.name AS cell_name,
         pe.attendance_status,
         pe.enrolled_by,
         u.full_name AS enrolled_by_name,
         pe.notes,
         pe.enrolled_at
       FROM programme_enrollments pe
       JOIN farmers f ON f.id = pe.farmer_id
       JOIN zones z ON z.id = f.zone_id
       LEFT JOIN blocks b ON b.id = f.block_id
       LEFT JOIN cells c ON c.id = f.cell_id
       LEFT JOIN users u ON u.id = pe.enrolled_by
       WHERE ${conditions.join(' AND ')}
       ORDER BY pe.enrolled_at DESC`,
      params,
    );

    return res.json({
      programme,
      enrollments: enrollmentsRes.rows,
      total: enrollmentsRes.rowCount,
    });
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/:id/enrollments',
  authenticate,
  validateBody(enrollFarmerSchema),
  async (req, res, next) => {
    try {
      const idCheck = uuidSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        return res.status(400).json({ error: 'Invalid programme ID format' });
      }
      const programmeId = idCheck.data;
      const { farmer_id, attendance_status, notes } = req.body;

      const enrollment = await withTransaction(async (client) => {
        const progRes = await client.query(
          'SELECT id, code, title, zone_id, block_id, status FROM programmes WHERE id = $1 LIMIT 1',
          [programmeId],
        );
        if (progRes.rowCount === 0) {
          throw createHttpError(404, 'Programme not found');
        }
        const programme = progRes.rows[0];

        if (
          !isLevel(req.user, 1) &&
          programme.zone_id !== null &&
          Number(programme.zone_id) !== Number(req.user.zone_id)
        ) {
          throw createHttpError(403, 'Access denied: programme is outside your assigned zone');
        }
        if (
          isLevel(req.user, 3, 4) &&
          programme.block_id !== null &&
          Number(programme.block_id) !== Number(req.user.block_id)
        ) {
          throw createHttpError(403, 'Access denied: programme is outside your assigned block');
        }

        const farmerRes = await client.query(
          'SELECT id, farmer_code, full_name, zone_id, block_id, cell_id FROM farmers WHERE id = $1 LIMIT 1',
          [farmer_id],
        );
        if (farmerRes.rowCount === 0) {
          throw createHttpError(404, 'Farmer not found');
        }
        const farmer = farmerRes.rows[0];
        assertRecordInGeoScope(req.user, farmer, 'farmer');

        if (programme.zone_id !== null && Number(programme.zone_id) !== Number(farmer.zone_id)) {
          throw createHttpError(400, 'Farmer belongs to a different zone than this programme');
        }

        const upsertRes = await client.query(
          `INSERT INTO programme_enrollments (
             programme_id, farmer_id, attendance_status, enrolled_by, notes
           )
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (programme_id, farmer_id)
           DO UPDATE SET
             attendance_status = EXCLUDED.attendance_status,
             notes = COALESCE(EXCLUDED.notes, programme_enrollments.notes),
             enrolled_by = EXCLUDED.enrolled_by
           RETURNING *`,
          [programme.id, farmer.id, attendance_status, req.user.id, notes ?? null],
        );

        const saved = upsertRes.rows[0];
        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'PROGRAMME_ENROLLMENT_SAVED',
            entityType: 'PROGRAMME_ENROLLMENT',
            entityId: saved.id,
            zoneId: farmer.zone_id,
            metadata: {
              programme_code: programme.code,
              farmer_code: farmer.farmer_code,
              attendance_status: saved.attendance_status,
            },
            ipAddress: getClientIp(req),
          },
          client,
        );

        return saved;
      });

      return res.status(201).json({ enrollment });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
