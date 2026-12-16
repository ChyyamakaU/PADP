import { z } from 'zod';
import { withTransaction } from '../config/db.js';
import { logAudit } from '../middleware/audit.js';
import { assertRecordInGeoScope, createHttpError } from '../utils/scope.js';

const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format');

const capturedAtSchema = z
  .string()
  .trim()
  .refine(
    (value) => /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value)),
    { message: 'captured_at must be a valid ISO 8601 timestamp' },
  );

export const createVisitSchema = z.object({
  farmer_id: z.string().uuid('Valid farmer_id is required'),
  visit_date: isoDateSchema,
  topic: z.string().trim().min(2).max(200),
  observations: z.string().trim().min(3).max(4000),
  recommendations: z.string().trim().max(4000).optional().nullable(),
  follow_up_required: z.boolean().optional().default(false),
  follow_up_date: z.union([isoDateSchema, z.null(), z.literal('')]).optional(),
  client_uuid: z.union([z.string().uuid(), z.null(), z.literal('')]).optional(),
  captured_at: z.union([capturedAtSchema, z.null(), z.literal('')]).optional(),
});

const VISIT_SELECT = `
  SELECT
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
  WHERE ev.id = $1
`;

/**
 * Shared field-visit writer used by both the online POST /api/extension/visits
 * route and the offline batch sync endpoint. Idempotent on client_uuid.
 */
export async function createExtensionVisit({
  user,
  body,
  ipAddress = null,
  clientUuid = null,
  capturedAt = null,
  syncSource = 'online',
}) {
  const {
    farmer_id,
    visit_date,
    topic,
    observations,
    recommendations,
    follow_up_required,
    follow_up_date,
  } = body;

  const cleanFollowUpDate = follow_up_required && follow_up_date ? follow_up_date : null;
  const effectiveClientUuid = clientUuid || body.client_uuid || null;
  const effectiveCapturedAt = capturedAt || body.captured_at || null;
  const effectiveSyncSource = syncSource === 'offline_queue' ? 'offline_queue' : 'online';

  return withTransaction(async (client) => {
    // Idempotent replay: a retried offline visit must not create a second record.
    if (effectiveClientUuid) {
      const existingRes = await client.query(
        `${VISIT_SELECT.replace('WHERE ev.id = $1', 'WHERE ev.client_uuid = $1')} LIMIT 1`,
        [effectiveClientUuid],
      );
      if (existingRes.rowCount > 0) {
        const existing = existingRes.rows[0];
        assertRecordInGeoScope(user, existing, 'extension visit', {
          ownerId: existing.officer_id,
        });
        return existing;
      }
    }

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
    assertRecordInGeoScope(user, farmer, 'farmer');

    const insertRes = await client.query(
      `INSERT INTO extension_visits (
         farmer_id, officer_id, zone_id, block_id, cell_id, visit_date,
         topic, observations, recommendations,
         follow_up_required, follow_up_date, follow_up_completed,
         client_uuid, captured_at, synced_at, sync_source
       )
       VALUES (
         $1, $2, $3, $4, $5, $6,
         $7, $8, $9,
         $10, $11, FALSE,
         COALESCE($12::uuid, gen_random_uuid()), COALESCE($13::timestamptz, NOW()), NOW(), $14
       )
       ON CONFLICT (client_uuid) DO NOTHING
       RETURNING id`,
      [
        farmer.id,
        user.id,
        farmer.zone_id,
        farmer.block_id,
        farmer.cell_id,
        visit_date,
        topic,
        observations,
        recommendations ?? null,
        follow_up_required,
        cleanFollowUpDate,
        effectiveClientUuid,
        effectiveCapturedAt,
        effectiveSyncSource,
      ],
    );

    if (insertRes.rowCount === 0) {
      const existingRes = await client.query(
        `${VISIT_SELECT.replace('WHERE ev.id = $1', 'WHERE ev.client_uuid = $1')} LIMIT 1`,
        [effectiveClientUuid],
      );
      if (existingRes.rowCount > 0) {
        return existingRes.rows[0];
      }
      throw createHttpError(409, 'This field visit has already been received.');
    }

    const newId = insertRes.rows[0].id;
    const fullRes = await client.query(VISIT_SELECT, [newId]);
    const created = fullRes.rows[0];

    await logAudit(
      {
        actorId: user.id,
        actorRole: user.role,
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
          client_uuid: created.client_uuid,
          captured_at: created.captured_at,
          sync_source: created.sync_source,
        },
        ipAddress,
      },
      client,
    );

    return created;
  });
}
