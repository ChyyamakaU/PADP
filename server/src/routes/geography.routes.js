import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { authenticate, requireLevels } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { getRoleLevel } from '../utils/roles.js';
import { validateHierarchyAndScope } from '../utils/scope.js';

const router = Router();

const createZoneSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(50).transform((v) => v.toUpperCase()),
  headquarters_town: z.string().trim().max(120).optional().nullable(),
  is_demo: z.boolean().optional().default(false),
});

const createBlockSchema = z.object({
  zone_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(50).transform((v) => v.toUpperCase()),
  lga: z.string().trim().max(120).optional().nullable(),
});

const createCellSchema = z.object({
  block_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(50).transform((v) => v.toUpperCase()),
});

const createVillageSchema = z.object({
  cell_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(120),
});

router.get('/tree', authenticate, async (req, res, next) => {
  try {
    const userLevel = getRoleLevel(req.user.role);
    const isPm = userLevel === 1;
    const zoneId = req.user.zone_id;
    const blockId = req.user.block_id;
    const cellId = req.user.cell_id;

    const departmentsRes = await query(
      'SELECT id, name, code, description, created_at FROM departments ORDER BY name ASC',
    );

    if (!isPm && !zoneId) {
      return res.json({
        departments: departmentsRes.rows,
        zones: [],
        blocks: [],
        cells: [],
        villages: [],
      });
    }

    if (userLevel === 3 && !blockId) {
      return res.json({
        departments: departmentsRes.rows,
        zones: [],
        blocks: [],
        cells: [],
        villages: [],
      });
    }

    const zonesRes = isPm
      ? await query('SELECT id, name, code, headquarters_town, is_demo, created_at FROM zones ORDER BY id ASC')
      : await query(
          'SELECT id, name, code, headquarters_town, is_demo, created_at FROM zones WHERE id = $1 ORDER BY id ASC',
          [zoneId],
        );

    const blocksRes = isPm
      ? await query('SELECT id, zone_id, name, code, lga, created_at FROM blocks ORDER BY zone_id ASC, name ASC')
      : (userLevel === 3 || (userLevel === 4 && blockId))
        ? await query(
            'SELECT id, zone_id, name, code, lga, created_at FROM blocks WHERE zone_id = $1 AND id = $2 ORDER BY name ASC',
            [zoneId, blockId],
          )
        : await query(
            'SELECT id, zone_id, name, code, lga, created_at FROM blocks WHERE zone_id = $1 ORDER BY name ASC',
            [zoneId],
          );

    const cellsRes = isPm
      ? await query(
          `SELECT c.id, c.block_id, b.zone_id, c.name, c.code, c.created_at
           FROM cells c
           JOIN blocks b ON b.id = c.block_id
           ORDER BY c.block_id ASC, c.name ASC`,
        )
      : userLevel === 4 && cellId
        ? await query(
            `SELECT c.id, c.block_id, b.zone_id, c.name, c.code, c.created_at
             FROM cells c
             JOIN blocks b ON b.id = c.block_id
             WHERE b.zone_id = $1 AND c.id = $2
             ORDER BY c.block_id ASC, c.name ASC`,
            [zoneId, cellId],
          )
        : (userLevel === 3 || (userLevel === 4 && blockId))
          ? await query(
              `SELECT c.id, c.block_id, b.zone_id, c.name, c.code, c.created_at
               FROM cells c
               JOIN blocks b ON b.id = c.block_id
               WHERE b.zone_id = $1 AND c.block_id = $2
               ORDER BY c.block_id ASC, c.name ASC`,
              [zoneId, blockId],
            )
          : await query(
              `SELECT c.id, c.block_id, b.zone_id, c.name, c.code, c.created_at
               FROM cells c
               JOIN blocks b ON b.id = c.block_id
               WHERE b.zone_id = $1
               ORDER BY c.block_id ASC, c.name ASC`,
              [zoneId],
            );

    const villagesRes = isPm
      ? await query(
          `SELECT v.id, v.cell_id, c.block_id, b.zone_id, v.name, v.created_at
           FROM villages v
           JOIN cells c ON c.id = v.cell_id
           JOIN blocks b ON b.id = c.block_id
           ORDER BY v.cell_id ASC, v.name ASC`,
        )
      : userLevel === 4 && cellId
        ? await query(
            `SELECT v.id, v.cell_id, c.block_id, b.zone_id, v.name, v.created_at
             FROM villages v
             JOIN cells c ON c.id = v.cell_id
             JOIN blocks b ON b.id = c.block_id
             WHERE b.zone_id = $1 AND v.cell_id = $2
             ORDER BY v.cell_id ASC, v.name ASC`,
            [zoneId, cellId],
          )
        : (userLevel === 3 || (userLevel === 4 && blockId))
          ? await query(
              `SELECT v.id, v.cell_id, c.block_id, b.zone_id, v.name, v.created_at
               FROM villages v
               JOIN cells c ON c.id = v.cell_id
               JOIN blocks b ON b.id = c.block_id
               WHERE b.zone_id = $1 AND c.block_id = $2
               ORDER BY v.cell_id ASC, v.name ASC`,
              [zoneId, blockId],
            )
          : await query(
              `SELECT v.id, v.cell_id, c.block_id, b.zone_id, v.name, v.created_at
               FROM villages v
               JOIN cells c ON c.id = v.cell_id
               JOIN blocks b ON b.id = c.block_id
               WHERE b.zone_id = $1
               ORDER BY v.cell_id ASC, v.name ASC`,
              [zoneId],
            );

    return res.json({
      departments: departmentsRes.rows,
      zones: zonesRes.rows,
      blocks: blocksRes.rows,
      cells: cellsRes.rows,
      villages: villagesRes.rows,
    });
  } catch (error) {
    return next(error);
  }
});

router.post(
  '/zones',
  authenticate,
  requireLevels(1),
  validateBody(createZoneSchema),
  async (req, res, next) => {
    try {
      const { name, code, headquarters_town, is_demo } = req.body;
      const result = await query(
        `INSERT INTO zones (name, code, headquarters_town, is_demo)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, code, headquarters_town, is_demo, created_at`,
        [name, code, headquarters_town ?? null, is_demo],
      );
      const zone = result.rows[0];

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'ZONE_CREATED',
        entityType: 'ZONE',
        entityId: zone.id,
        zoneId: zone.id,
        metadata: { name: zone.name, code: zone.code },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({ zone });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  '/blocks',
  authenticate,
  requireLevels(1),
  validateBody(createBlockSchema),
  async (req, res, next) => {
    try {
      const { zone_id, name, code, lga } = req.body;
      await validateHierarchyAndScope(null, req.user, { zone_id });

      const result = await query(
        `INSERT INTO blocks (zone_id, name, code, lga)
         VALUES ($1, $2, $3, $4)
         RETURNING id, zone_id, name, code, lga, created_at`,
        [zone_id, name, code, lga ?? null],
      );
      const block = result.rows[0];

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'BLOCK_CREATED',
        entityType: 'BLOCK',
        entityId: block.id,
        zoneId: block.zone_id,
        metadata: { name: block.name, code: block.code, lga: block.lga },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({ block });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  '/cells',
  authenticate,
  requireLevels(1),
  validateBody(createCellSchema),
  async (req, res, next) => {
    try {
      const { block_id, name, code } = req.body;
      const blockRes = await query('SELECT id, zone_id FROM blocks WHERE id = $1', [block_id]);
      if (blockRes.rowCount === 0) {
        return res.status(400).json({ error: 'Selected block does not exist' });
      }
      const zoneId = blockRes.rows[0].zone_id;

      const result = await query(
        `INSERT INTO cells (block_id, name, code)
         VALUES ($1, $2, $3)
         RETURNING id, block_id, name, code, created_at`,
        [block_id, name, code],
      );
      const cell = result.rows[0];

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'CELL_CREATED',
        entityType: 'CELL',
        entityId: cell.id,
        zoneId,
        metadata: { name: cell.name, code: cell.code, block_id: cell.block_id },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({ cell });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  '/villages',
  authenticate,
  requireLevels(1, 2),
  validateBody(createVillageSchema),
  async (req, res, next) => {
    try {
      const { cell_id, name } = req.body;
      const cellRes = await query(
        `SELECT c.id, c.block_id, b.zone_id
         FROM cells c
         JOIN blocks b ON b.id = c.block_id
         WHERE c.id = $1`,
        [cell_id],
      );

      if (cellRes.rowCount === 0) {
        return res.status(400).json({ error: 'Selected cell does not exist' });
      }

      const { block_id, zone_id } = cellRes.rows[0];
      await validateHierarchyAndScope(null, req.user, {
        zone_id,
        block_id,
        cell_id,
      });

      const result = await query(
        `INSERT INTO villages (cell_id, name)
         VALUES ($1, $2)
         RETURNING id, cell_id, name, created_at`,
        [cell_id, name],
      );
      const village = result.rows[0];

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'VILLAGE_CREATED',
        entityType: 'VILLAGE',
        entityId: village.id,
        zoneId: zone_id,
        metadata: { name: village.name, cell_id: village.cell_id },
        ipAddress: getClientIp(req),
      });

      return res.status(201).json({ village });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
