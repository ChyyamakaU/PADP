import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../config/db.js';
import { getClientIp } from '../middleware/audit.js';
import { validatePublicFarmerRegistration } from '../validators/farmerRegistrationValidator.js';
import { createPublicFarmerRegistration } from '../services/publicFarmerRegistration.js';

const router = Router();

const publicRegisterRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many registration submissions from this network. Please try again later.' },
});

/**
 * GET /api/public/overview
 * Strictly non-personal public data for the PADP institutional website.
 * NDPA 2023 compliant: returns only aggregate metrics, HQ departments,
 * public Zone/Block/LGA/Cell summaries, PUBLISHED advisories (author job title only),
 * and ACTIVE/PLANNED programmes (no participant personal information).
 */
router.get('/overview', async (_req, res, next) => {
  try {
    const [
      statsRes,
      departmentsRes,
      zonesRes,
      blocksRes,
      villagesRes,
      cellCountsRes,
      advisoriesRes,
      programmesRes,
    ] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM zones) AS zones_count,
          (SELECT COUNT(*)::int FROM zones) AS total_zones,
          (SELECT COUNT(*)::int FROM blocks) AS blocks_count,
          (SELECT COUNT(*)::int FROM cells) AS cells_count,
          (SELECT COUNT(DISTINCT NULLIF(TRIM(lga), ''))::int FROM blocks) AS lgas_count,
          (SELECT COUNT(*)::int FROM farmers WHERE verification_status = 'VERIFIED') AS total_farmers,
          (SELECT COUNT(*)::int FROM farmers WHERE verification_status = 'VERIFIED') AS verified_farmers,
          (SELECT COUNT(*)::int FROM farmers WHERE verification_status = 'VERIFIED') AS registered_farmers_count,
          (SELECT COUNT(*)::int FROM programmes WHERE status = 'ACTIVE') AS active_programmes_count,
          (SELECT COUNT(*)::int FROM advisories WHERE status = 'PUBLISHED') AS published_advisories_count
      `),
      query(`
        SELECT id, name, code, description
        FROM departments
        ORDER BY id ASC
      `),
      query(`
        SELECT id, name, code, headquarters_town, is_demo
        FROM zones
        ORDER BY id ASC
      `),
      query(`
        SELECT id, zone_id, name, lga
        FROM blocks
        ORDER BY zone_id ASC, name ASC
      `),
      query(`
        SELECT c.block_id, v.name
        FROM villages v
        JOIN cells c ON c.id = v.cell_id
        ORDER BY v.name ASC
      `),
      query(`
        SELECT b.zone_id, COUNT(c.id)::int AS cells_count
        FROM blocks b
        LEFT JOIN cells c ON c.block_id = b.id
        GROUP BY b.zone_id
      `),
      query(`
        SELECT
          a.id,
          a.title,
          a.topic,
          a.crop_focus,
          a.zone_id,
          COALESCE(z.name, 'State-wide') AS zone_name,
          a.body,
          COALESCE(a.published_at, a.created_at) AS published_at,
          COALESCE(u.job_title, 'PADP Technical Desk') AS author_title
        FROM advisories a
        LEFT JOIN zones z ON z.id = a.zone_id
        LEFT JOIN users u ON u.id = a.published_by
        WHERE a.status = 'PUBLISHED'
        ORDER BY COALESCE(a.published_at, a.created_at) DESC
        LIMIT 6
      `),
      query(`
        SELECT
          p.id,
          p.code,
          p.title,
          p.category,
          p.description,
          p.zone_id,
          COALESCE(z.name, 'State-wide') AS zone_name,
          d.name AS department_name,
          p.start_date,
          p.end_date,
          p.target_participants,
          p.status
        FROM programmes p
        LEFT JOIN zones z ON z.id = p.zone_id
        LEFT JOIN departments d ON d.id = p.department_id
        WHERE p.status IN ('ACTIVE', 'PLANNED')
        ORDER BY
          CASE p.status WHEN 'ACTIVE' THEN 0 ELSE 1 END ASC,
          p.start_date ASC NULLS LAST,
          p.created_at DESC
        LIMIT 6
      `),
    ]);

    const cellsCountByZone = new Map(
      cellCountsRes.rows.map((row) => [Number(row.zone_id), Number(row.cells_count)]),
    );

    const villagesByBlock = new Map();
    for (const row of villagesRes.rows) {
      const bId = Number(row.block_id);
      if (!villagesByBlock.has(bId)) {
        villagesByBlock.set(bId, []);
      }
      villagesByBlock.get(bId).push(row.name);
    }

    const blocksByZone = new Map();
    for (const block of blocksRes.rows) {
      const zId = Number(block.zone_id);
      if (!blocksByZone.has(zId)) {
        blocksByZone.set(zId, []);
      }
      blocksByZone.get(zId).push({
        id: block.id,
        name: block.name,
        lga: block.lga,
        villages: villagesByBlock.get(Number(block.id)) || [],
      });
    }

    const zones = zonesRes.rows.map((zone) => {
      const zoneBlocks = blocksByZone.get(Number(zone.id)) || [];
      const lgas = Array.from(
        new Set(
          zoneBlocks
            .map((b) => (b.lga ? String(b.lga).trim() : ''))
            .filter(Boolean),
        ),
      );
      return {
        id: zone.id,
        name: zone.name,
        code: zone.code,
        headquarters_town: zone.headquarters_town,
        is_demo: zone.is_demo,
        lgas,
        blocks_count: zoneBlocks.length,
        cells_count: cellsCountByZone.get(Number(zone.id)) || 0,
        blocks: zoneBlocks,
      };
    });

    return res.json({
      stats: statsRes.rows[0],
      departments: departmentsRes.rows,
      zones,
      advisories: advisoriesRes.rows,
      programmes: programmesRes.rows,
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/public/register
 * NDPA 2023-compliant public self-registration for Plateau State farmers with web access.
 * Never returns existing farmer records; returns only a confirmation reference code.
 */
router.post(
  '/register',
  publicRegisterRateLimiter,
  validatePublicFarmerRegistration,
  async (req, res, next) => {
    try {
      const body = req.body;
      const created = await createPublicFarmerRegistration(body, {
        ipAddress: getClientIp(req),
        clientUuid: body.client_uuid ?? null,
        capturedAt: body.captured_at ?? null,
        syncSource: 'online',
      });

      return res.status(201).json({
        message:
          'Registration received! Please keep your PADP reference code — your Zonal Office or Village Extension Agent will verify your details.',
        farmer_code: created.farmer_code,
        verification_status: created.verification_status,
      });
    } catch (error) {
      if (error?.code === 'ALREADY_REGISTERED') {
        return res.status(409).json({
          code: 'ALREADY_REGISTERED',
          message: 'A farmer with this name and phone number is already registered.',
          existingRegistrationId: error.existingRegistrationId ?? null,
        });
      }
      if (error?.fieldErrors) {
        return res.status(error.status || 400).json({
          message: error.message,
          errors: error.fieldErrors,
        });
      }
      return next(error);
    }
  },
);

export default router;
