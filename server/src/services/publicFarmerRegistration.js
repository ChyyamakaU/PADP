import { query, withTransaction } from '../config/db.js';
import { logAudit } from '../middleware/audit.js';
import { generateFarmerCode, normalizeNigerianPhone } from '../utils/codes.js';
import {
  createAlreadyRegisteredError,
  findDuplicateFarmer,
  normalizeFullName,
  normalizePhoneNumber,
} from '../utils/farmerNormalization.js';
import { createHttpError } from '../utils/scope.js';
import { validateVillageForLga } from '../data/plateauVillages.js';

let webSourceConstraintEnsured = false;

export async function ensureWebPublicSourceConstraint() {
  if (webSourceConstraintEnsured) return;
  try {
    await query(
      `ALTER TABLE farmers DROP CONSTRAINT IF EXISTS farmers_registration_source_check;
       ALTER TABLE farmers ADD CONSTRAINT farmers_registration_source_check
         CHECK (registration_source IN ('OFFICER_ASSISTED', 'USSD', 'WEB_PUBLIC'));`,
    );
  } catch {
    // Proceed even if constraint is already updated or DB role restricts DDL
  }
  webSourceConstraintEnsured = true;
}

/**
 * Shared public farmer registration writer used by both the online
 * POST /api/public/register route and the offline batch sync endpoint.
 * Idempotent on client_uuid so retried offline submissions never duplicate.
 */
export async function createPublicFarmerRegistration(
  body,
  { ipAddress = null, clientUuid = null, capturedAt = null, syncSource = 'online' } = {},
) {
  await ensureWebPublicSourceConstraint();

  const normalizedPhone = normalizeNigerianPhone(body.phone_number);
  if (!normalizedPhone || normalizedPhone.length < 10) {
    const err = createHttpError(
      400,
      'Please correct the highlighted registration fields.',
    );
    err.fieldErrors = {
      phone_number: 'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)',
    };
    throw err;
  }
  const matchPhone = normalizePhoneNumber(body.phone_number);
  const normalizedName = normalizeFullName(body.full_name);

  const blockId =
    body.block_id !== undefined && body.block_id !== null && body.block_id !== ''
      ? Number(body.block_id)
      : null;
  const farmSize =
    body.farm_size_hectares !== undefined &&
    body.farm_size_hectares !== null &&
    body.farm_size_hectares !== ''
      ? Number(body.farm_size_hectares)
      : null;
  const effectiveClientUuid = clientUuid || body.client_uuid || null;
  const effectiveCapturedAt = capturedAt || body.captured_at || null;
  const effectiveSyncSource = syncSource === 'offline_queue' ? 'offline_queue' : 'online';

  return withTransaction(async (client) => {
    // Idempotent replay: same device-generated UUID = same registration.
    if (effectiveClientUuid) {
      const existingRes = await client.query(
        `SELECT id, farmer_code, verification_status, client_uuid, captured_at, synced_at, sync_source
         FROM farmers
         WHERE client_uuid = $1
         LIMIT 1`,
        [effectiveClientUuid],
      );
      if (existingRes.rowCount > 0) {
        return existingRes.rows[0];
      }
    }

    // Duplicate identity: normalized phone AND normalized full name already exist.
    const duplicateFarmer = await findDuplicateFarmer(client, {
      normalizedPhone: matchPhone,
      normalizedName,
    });
    if (duplicateFarmer) {
      throw createAlreadyRegisteredError(duplicateFarmer);
    }

    const zoneRes = await client.query('SELECT id, name FROM zones WHERE id = $1 LIMIT 1', [
      body.zone_id,
    ]);
    if (zoneRes.rowCount === 0) {
      const err = createHttpError(400, 'Please correct the highlighted registration fields.');
      err.fieldErrors = { zone_id: 'Selected agricultural zone does not exist' };
      throw err;
    }

    if (blockId === null) {
      const err = createHttpError(400, 'Please correct the highlighted registration fields.');
      err.fieldErrors = { block_id: 'Please select your LGA / extension block' };
      throw err;
    }

    const blockRes = await client.query(
      'SELECT id, zone_id, name, lga FROM blocks WHERE id = $1 LIMIT 1',
      [blockId],
    );
    if (blockRes.rowCount === 0) {
      const err = createHttpError(400, 'Please correct the highlighted registration fields.');
      err.fieldErrors = { block_id: 'Selected LGA / extension block does not exist' };
      throw err;
    }
    const blockRow = blockRes.rows[0];
    if (Number(blockRow.zone_id) !== Number(body.zone_id)) {
      const err = createHttpError(400, 'Please correct the highlighted registration fields.');
      err.fieldErrors = {
        block_id: 'Selected LGA / extension block does not belong to the chosen zone',
      };
      throw err;
    }

    const blockVillagesRes = await client.query(
      `SELECT v.name
       FROM villages v
       JOIN cells c ON c.id = v.cell_id
       WHERE c.block_id = $1`,
      [blockId],
    );
    const dbVillageNames = blockVillagesRes.rows.map((r) => r.name);
    const villageValidation = validateVillageForLga(
      body.village_name,
      blockRow.lga || blockRow.name,
      dbVillageNames,
    );
    if (!villageValidation.valid) {
      const err = createHttpError(400, 'Please correct the highlighted registration fields.');
      err.fieldErrors = { village_name: villageValidation.error };
      throw err;
    }
    const canonicalVillageName = villageValidation.canonicalName;

    // Privacy-preserving duplicate check (never expose existing farmer name or code)
    const dupPhone = await client.query(
      'SELECT id, farmer_code FROM farmers WHERE phone = $1 OR padp_normalize_phone(phone) = $2 LIMIT 1',
      [normalizedPhone, matchPhone],
    );
    if (dupPhone.rowCount > 0) {
      const err = createHttpError(
        409,
        'This phone number is already registered with PADP. Please contact your nearest Zonal Office or Village Extension Agent for assistance.',
      );
      err.fieldErrors = {
        phone_number: 'This phone number is already registered with PADP',
      };
      throw err;
    }

    let farmerCode = generateFarmerCode();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const codeCheck = await client.query('SELECT 1 FROM farmers WHERE farmer_code = $1 LIMIT 1', [
        farmerCode,
      ]);
      if (codeCheck.rowCount === 0) break;
      farmerCode = generateFarmerCode();
    }

    const insertRes = await client.query(
      `INSERT INTO farmers (
         farmer_code, full_name, phone, gender, is_wia_member, is_contact_farmer,
         zone_id, block_id, village_name_text, primary_crops, farm_size_hectares,
         registration_source, verification_status, is_demo,
         client_uuid, captured_at, synced_at, sync_source
       )
       VALUES (
         $1, $2, $3, $4, FALSE, FALSE,
         $5, $6, $7, $8, $9,
         'WEB_PUBLIC', 'PENDING', FALSE,
         COALESCE($10::uuid, gen_random_uuid()), COALESCE($11::timestamptz, NOW()), NOW(), $12
       )
       ON CONFLICT DO NOTHING
       RETURNING id, farmer_code, verification_status, client_uuid, captured_at, synced_at, sync_source`,
      [
        farmerCode,
        body.full_name,
        normalizedPhone,
        body.gender,
        body.zone_id,
        blockId,
        canonicalVillageName,
        body.primary_crop,
        farmSize,
        effectiveClientUuid,
        effectiveCapturedAt,
        effectiveSyncSource,
      ],
    );

    if (insertRes.rowCount === 0) {
      if (effectiveClientUuid) {
        const existingRes = await client.query(
          `SELECT id, farmer_code, verification_status, client_uuid, captured_at, synced_at, sync_source
           FROM farmers
           WHERE client_uuid = $1
           LIMIT 1`,
          [effectiveClientUuid],
        );
        if (existingRes.rowCount > 0) {
          return existingRes.rows[0];
        }
      }

      // A concurrent insert may have won the race on normalized identity.
      const duplicateOnConflict = await findDuplicateFarmer(client, {
        normalizedPhone: matchPhone,
        normalizedName,
      });
      if (duplicateOnConflict) {
        throw createAlreadyRegisteredError(duplicateOnConflict);
      }

      const phoneOnConflict = await client.query(
        'SELECT id, farmer_code FROM farmers WHERE phone = $1 OR padp_normalize_phone(phone) = $2 LIMIT 1',
        [normalizedPhone, matchPhone],
      );
      if (phoneOnConflict.rowCount > 0) {
        const err = createHttpError(
          409,
          'This phone number is already registered with PADP. Please contact your nearest Zonal Office or Village Extension Agent for assistance.',
        );
        err.fieldErrors = {
          phone_number: 'This phone number is already registered with PADP',
        };
        throw err;
      }
      throw createHttpError(409, 'This registration has already been received.');
    }

    const created = insertRes.rows[0];
    await logAudit(
      {
        actorId: null,
        actorRole: 'WEB_FARMER',
        action: 'FARMER_REGISTERED_WEB',
        entityType: 'FARMER',
        entityId: created.id,
        zoneId: body.zone_id,
        metadata: {
          farmer_code: created.farmer_code,
          registration_source: 'WEB_PUBLIC',
          consent_given: true,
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
