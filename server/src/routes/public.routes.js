import { Router } from 'express';
import { query } from '../config/db.js';

const router = Router();

/**
 * GET /api/public/overview
 * Strictly non-personal public data for the PADP Digital institutional website.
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
      cellCountsRes,
      advisoriesRes,
      programmesRes,
    ] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM zones) AS zones_count,
          (SELECT COUNT(*)::int FROM blocks) AS blocks_count,
          (SELECT COUNT(*)::int FROM cells) AS cells_count,
          (SELECT COUNT(DISTINCT NULLIF(TRIM(lga), ''))::int FROM blocks) AS lgas_count,
          (SELECT COUNT(*)::int FROM farmers) AS registered_farmers_count,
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

export default router;
