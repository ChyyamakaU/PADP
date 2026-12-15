import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, requireLevels } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { toCsv } from '../utils/csv.js';
import { getRoleLevel, isLevel } from '../utils/roles.js';
import { applyGeoScope } from '../utils/scope.js';

const router = Router();

function calcPct(numerator, denominator) {
  if (!denominator || denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

router.get('/metrics', authenticate, async (req, res, next) => {
  try {
    const userLevel = getRoleLevel(req.user.role);
    const pmZoneFilter =
      userLevel === 1 && req.query.zone_id !== undefined && req.query.zone_id !== ''
        ? Number(req.query.zone_id)
        : null;
    const activePmZoneId =
      Number.isInteger(pmZoneFilter) && pmZoneFilter > 0 ? pmZoneFilter : null;

    // 1. Farmers aggregate
    const fParams = [];
    const fConds = [];
    applyGeoScope(req.user, 'f', fParams, fConds);
    if (activePmZoneId) {
      fParams.push(activePmZoneId);
      fConds.push(`f.zone_id = $${fParams.length}`);
    }
    const fWhere = fConds.length ? `WHERE ${fConds.join(' AND ')}` : '';

    const farmerAggRes = await query(
      `SELECT
         COUNT(*)::int AS total_farmers,
         COUNT(*) FILTER (WHERE f.verification_status = 'VERIFIED')::int AS verified_farmers,
         COUNT(*) FILTER (WHERE f.verification_status = 'PENDING')::int AS pending_farmers,
         COUNT(*) FILTER (WHERE f.registration_source = 'USSD')::int AS ussd_farmers,
         COUNT(*) FILTER (WHERE f.is_wia_member = TRUE)::int AS wia_farmers
       FROM farmers f
       ${fWhere}`,
      fParams,
    );

    // 2. Visits aggregate
    const vParams = [];
    const vConds = [];
    applyGeoScope(req.user, 'ev', vParams, vConds);
    if (activePmZoneId) {
      vParams.push(activePmZoneId);
      vConds.push(`ev.zone_id = $${vParams.length}`);
    }
    const vWhere = vConds.length ? `WHERE ${vConds.join(' AND ')}` : '';

    const visitAggRes = await query(
      `SELECT
         COUNT(*)::int AS total_visits,
         COUNT(DISTINCT ev.farmer_id)::int AS farmers_reached,
         COUNT(*) FILTER (WHERE ev.follow_up_required = TRUE AND ev.follow_up_completed = FALSE)::int AS follow_ups_due,
         COUNT(*) FILTER (WHERE ev.follow_up_required = TRUE AND ev.follow_up_completed = TRUE)::int AS follow_ups_completed
       FROM extension_visits ev
       ${vWhere}`,
      vParams,
    );

    // 3. Farmer queries aggregate
    const qParams = [];
    const qConds = [];
    applyGeoScope(req.user, 'fq', qParams, qConds);
    if (activePmZoneId) {
      qParams.push(activePmZoneId);
      qConds.push(`fq.zone_id = $${qParams.length}`);
    }
    const qWhere = qConds.length ? `WHERE ${qConds.join(' AND ')}` : '';

    const queryAggRes = await query(
      `SELECT
         COUNT(*)::int AS total_queries,
         COUNT(*) FILTER (WHERE fq.status = 'OPEN')::int AS open_queries,
         COUNT(*) FILTER (WHERE fq.status = 'IN_PROGRESS')::int AS in_progress_queries,
         COUNT(*) FILTER (WHERE fq.status = 'RESOLVED')::int AS resolved_queries
       FROM farmer_queries fq
       ${qWhere}`,
      qParams,
    );

    // 4. Programmes aggregate (state-wide + user's zone/block for non-Level-1, or filtered zone for Level 1)
    const pParams = [];
    const pConds = [];
    if (userLevel !== 1) {
      if (req.user.zone_id) {
        pParams.push(req.user.zone_id);
        const zIdx = `$${pParams.length}`;
        if ((userLevel === 3 || userLevel === 4) && req.user.block_id) {
          pParams.push(req.user.block_id);
          const bIdx = `$${pParams.length}`;
          pConds.push(`(p.zone_id IS NULL OR (p.zone_id = ${zIdx} AND (p.block_id IS NULL OR p.block_id = ${bIdx})))`);
        } else {
          pConds.push(`(p.zone_id IS NULL OR p.zone_id = ${zIdx})`);
        }
      } else {
        pConds.push('p.zone_id IS NULL');
      }
    } else if (activePmZoneId) {
      pParams.push(activePmZoneId);
      pConds.push(`(p.zone_id IS NULL OR p.zone_id = $${pParams.length})`);
    }
    const pWhere = pConds.length ? `WHERE ${pConds.join(' AND ')}` : '';

    const progAggRes = await query(
      `SELECT
         COUNT(*)::int AS total_programmes,
         COUNT(*) FILTER (WHERE p.status = 'ACTIVE')::int AS active_programmes
       FROM programmes p
       ${pWhere}`,
      pParams,
    );

    // 5. Zone / Territory breakdown
    const zbParams = [];
    const zbZoneConds = [];
    const zbFarmerJoinConds = [];
    const zbVisitJoinConds = [];
    const zbQueryJoinConds = [];

    if (userLevel !== 1) {
      if (req.user.zone_id) {
        zbParams.push(req.user.zone_id);
        zbZoneConds.push(`z.id = $${zbParams.length}`);
      } else {
        zbZoneConds.push('1 = 0');
      }

      if (userLevel === 3 || userLevel === 4) {
        if (req.user.block_id) {
          zbParams.push(req.user.block_id);
          const p = `$${zbParams.length}`;
          zbFarmerJoinConds.push(`f.block_id = ${p}`);
          zbVisitJoinConds.push(`ev.block_id = ${p}`);
          zbQueryJoinConds.push(`fq.block_id = ${p}`);
        } else if (userLevel === 3) {
          zbZoneConds.push('1 = 0');
        }
        if (userLevel === 4 && req.user.cell_id) {
          zbParams.push(req.user.cell_id);
          const p = `$${zbParams.length}`;
          zbFarmerJoinConds.push(`f.cell_id = ${p}`);
          zbVisitJoinConds.push(`ev.cell_id = ${p}`);
          zbQueryJoinConds.push(`fq.cell_id = ${p}`);
        }
      }
    } else if (activePmZoneId) {
      zbParams.push(activePmZoneId);
      zbZoneConds.push(`z.id = $${zbParams.length}`);
    }

    const zbWhere = zbZoneConds.length ? `WHERE ${zbZoneConds.join(' AND ')}` : '';
    const fExtra = zbFarmerJoinConds.length ? `AND ${zbFarmerJoinConds.join(' AND ')}` : '';
    const vExtra = zbVisitJoinConds.length ? `AND ${zbVisitJoinConds.join(' AND ')}` : '';
    const qExtra = zbQueryJoinConds.length ? `AND ${zbQueryJoinConds.join(' AND ')}` : '';

    const zoneBreakdownRes = await query(
      `SELECT
         z.id AS zone_id,
         z.name AS zone_name,
         z.code AS zone_code,
         COALESCE(fa.total_farmers, 0)::int AS total_farmers,
         COALESCE(fa.verified_farmers, 0)::int AS verified_farmers,
         COALESCE(fa.pending_farmers, 0)::int AS pending_farmers,
         COALESCE(fa.ussd_farmers, 0)::int AS ussd_farmers,
         COALESCE(fa.wia_farmers, 0)::int AS wia_farmers,
         COALESCE(va.total_visits, 0)::int AS total_visits,
         COALESCE(qa.open_queries, 0)::int AS open_queries
       FROM zones z
       LEFT JOIN (
         SELECT
           f.zone_id,
           COUNT(*)::int AS total_farmers,
           COUNT(*) FILTER (WHERE f.verification_status = 'VERIFIED')::int AS verified_farmers,
           COUNT(*) FILTER (WHERE f.verification_status = 'PENDING')::int AS pending_farmers,
           COUNT(*) FILTER (WHERE f.registration_source = 'USSD')::int AS ussd_farmers,
           COUNT(*) FILTER (WHERE f.is_wia_member = TRUE)::int AS wia_farmers
         FROM farmers f
         WHERE 1 = 1 ${fExtra}
         GROUP BY f.zone_id
       ) fa ON fa.zone_id = z.id
       LEFT JOIN (
         SELECT
           ev.zone_id,
           COUNT(*)::int AS total_visits
         FROM extension_visits ev
         WHERE 1 = 1 ${vExtra}
         GROUP BY ev.zone_id
       ) va ON va.zone_id = z.id
       LEFT JOIN (
         SELECT
           fq.zone_id,
           COUNT(*) FILTER (WHERE fq.status = 'OPEN')::int AS open_queries
         FROM farmer_queries fq
         WHERE 1 = 1 ${qExtra}
         GROUP BY fq.zone_id
       ) qa ON qa.zone_id = z.id
       ${zbWhere}
       ORDER BY z.id ASC`,
      zbParams,
    );

    const fAgg = farmerAggRes.rows[0];
    const vAgg = visitAggRes.rows[0];
    const qAgg = queryAggRes.rows[0];
    const pAgg = progAggRes.rows[0];

    const totalFollowUps = vAgg.follow_ups_due + vAgg.follow_ups_completed;

    const breakdownRows =
      userLevel === 3 || userLevel === 4
        ? zoneBreakdownRes.rows.map((row) => {
            const scopeParts = [
              row.zone_name,
              req.user.block_name ? `${req.user.block_name} Block` : null,
              userLevel === 4 && req.user.cell_name ? `${req.user.cell_name} Cell` : null,
            ].filter(Boolean);
            return {
              ...row,
              zone_name: scopeParts.join(' › '),
            };
          })
        : zoneBreakdownRes.rows;

    return res.json({
      total_farmers: fAgg.total_farmers,
      verified_farmers: fAgg.verified_farmers,
      pending_farmers: fAgg.pending_farmers,
      ussd_farmers: fAgg.ussd_farmers,
      wia_farmers: fAgg.wia_farmers,
      total_visits: vAgg.total_visits,
      farmers_reached: vAgg.farmers_reached,
      follow_ups_due: vAgg.follow_ups_due,
      follow_ups_completed: vAgg.follow_ups_completed,
      total_queries: qAgg.total_queries,
      open_queries: qAgg.open_queries,
      in_progress_queries: qAgg.in_progress_queries,
      resolved_queries: qAgg.resolved_queries,
      total_programmes: pAgg.total_programmes,
      active_programmes: pAgg.active_programmes,
      verification_rate_pct: calcPct(fAgg.verified_farmers, fAgg.total_farmers),
      extension_coverage_pct: calcPct(vAgg.farmers_reached, fAgg.total_farmers),
      follow_up_completion_pct: calcPct(vAgg.follow_ups_completed, totalFollowUps),
      zone_breakdown: breakdownRows,
    });
  } catch (error) {
    return next(error);
  }
});

router.get(
  '/export/farmers.csv',
  authenticate,
  requireLevels(1, 2),
  async (req, res, next) => {
    try {
      const params = [];
      const conditions = [];
      applyGeoScope(req.user, 'f', params, conditions);
      if (isLevel(req.user, 1) && req.query.zone_id !== undefined && req.query.zone_id !== '') {
        const parsedZone = Number(req.query.zone_id);
        if (Number.isInteger(parsedZone) && parsedZone > 0) {
          params.push(parsedZone);
          conditions.push(`f.zone_id = $${params.length}`);
        }
      }
      const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const result = await query(
        `SELECT
           f.farmer_code,
           f.full_name,
           f.phone,
           f.gender,
           f.is_wia_member,
           f.farmer_group,
           f.is_contact_farmer,
           z.name AS zone_name,
           b.name AS block_name,
           c.name AS cell_name,
           COALESCE(v.name, f.village_name_text) AS village_name,
           f.primary_crops,
           f.farm_size_hectares,
           f.registration_source,
           f.verification_status,
           f.created_at
         FROM farmers f
         JOIN zones z ON z.id = f.zone_id
         LEFT JOIN blocks b ON b.id = f.block_id
         LEFT JOIN cells c ON c.id = f.cell_id
         LEFT JOIN villages v ON v.id = f.village_id
         ${whereClause}
         ORDER BY z.id ASC, f.created_at DESC`,
        params,
      );

      const headers = [
        { key: 'farmer_code', label: 'Farmer Code' },
        { key: 'full_name', label: 'Full Name' },
        { key: 'phone', label: 'Phone' },
        { key: 'gender', label: 'Gender' },
        { key: 'is_wia_member', label: 'WIA Member' },
        { key: 'farmer_group', label: 'Farmer Group' },
        { key: 'is_contact_farmer', label: 'Contact Farmer' },
        { key: 'zone_name', label: 'Zone' },
        { key: 'block_name', label: 'Block' },
        { key: 'cell_name', label: 'Cell' },
        { key: 'village_name', label: 'Village' },
        { key: 'primary_crops', label: 'Primary Crops' },
        { key: 'farm_size_hectares', label: 'Farm Size (Ha)' },
        { key: 'registration_source', label: 'Registration Source' },
        { key: 'verification_status', label: 'Verification Status' },
        { key: 'created_at', label: 'Registered At' },
      ];

      const csvBody = toCsv(headers, result.rows);

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'CSV_EXPORT_FARMERS',
        entityType: 'FARMER',
        entityId: null,
        zoneId: req.user.zone_id ?? null,
        metadata: { row_count: result.rowCount },
        ipAddress: getClientIp(req),
      });

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="padp-farmers-export.csv"');
      return res.status(200).send(csvBody);
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  '/audit-logs',
  authenticate,
  requireLevels(1),
  async (req, res, next) => {
    try {
      const limitRaw = Number(req.query.limit ?? 100);
      const limit = Number.isInteger(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 250) : 100;

      const params = [];
      const conditions = [];

      if (isLevel(req.user, 2)) {
        if (!req.user.zone_id) {
          return res.json({ audit_logs: [], total: 0 });
        }
        params.push(req.user.zone_id);
        conditions.push(`al.zone_id = $${params.length}`);
      }

      params.push(limit);
      const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const result = await query(
        `SELECT
           al.id,
           al.actor_id,
           u.full_name AS actor_name,
           u.email AS actor_email,
           al.actor_role,
           al.action,
           al.entity_type,
           al.entity_id,
           al.zone_id,
           z.name AS zone_name,
           al.metadata,
           al.ip_address,
           al.created_at
         FROM audit_logs al
         LEFT JOIN users u ON u.id = al.actor_id
         LEFT JOIN zones z ON z.id = al.zone_id
         ${whereClause}
         ORDER BY al.created_at DESC
         LIMIT $${params.length}`,
        params,
      );

      return res.json({ audit_logs: result.rows, total: result.rowCount });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
