import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../config/db.js';
import { authenticate, requireLevels } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { generateFarmerCode, normalizeNigerianPhone } from '../utils/codes.js';
import {
  createAlreadyRegisteredError,
  findDuplicateFarmer,
  normalizeFullName,
  normalizePhoneNumber,
} from '../utils/farmerNormalization.js';
import { isLevel } from '../utils/roles.js';
import {
  applyGeoScope,
  assertRecordInGeoScope,
  createHttpError,
  validateHierarchyAndScope,
} from '../utils/scope.js';
import { validateVillageForLga } from '../data/plateauVillages.js';
import { validateOfficerFarmerRegistration } from '../validators/farmerRegistrationValidator.js';

const router = Router();

const uuidSchema = z.string().uuid();
const optionalId = z.union([z.coerce.number().int().positive(), z.null()]).optional();

const verifyFarmerSchema = z.object({
  verification_status: z.enum(['VERIFIED', 'REJECTED']),
  verification_notes: z.string().trim().max(1000).optional().nullable(),
  block_id: optionalId,
  cell_id: optionalId,
  village_id: optionalId,
  village_name_text: z.string().trim().max(150).optional().nullable(),
});

const FARMER_SELECT = `
  f.id,
  f.farmer_code,
  f.full_name,
  f.phone,
  f.gender,
  f.is_wia_member,
  f.farmer_group,
  f.is_contact_farmer,
  f.zone_id,
  z.name AS zone_name,
  f.block_id,
  b.name AS block_name,
  f.cell_id,
  c.name AS cell_name,
  f.village_id,
  v.name AS village_name,
  f.village_name_text,
  f.primary_crops,
  f.farm_size_hectares,
  f.registration_source,
  f.verification_status,
  f.verification_notes,
  f.verified_by,
  vu.full_name AS verified_by_name,
  f.verified_at,
  f.registered_by,
  ru.full_name AS registered_by_name,
  f.is_demo,
  f.client_uuid,
  f.captured_at,
  f.synced_at,
  f.sync_source,
  f.created_at,
  f.updated_at
`;

const FARMER_JOINS = `
  FROM farmers f
  JOIN zones z ON z.id = f.zone_id
  LEFT JOIN blocks b ON b.id = f.block_id
  LEFT JOIN cells c ON c.id = f.cell_id
  LEFT JOIN villages v ON v.id = f.village_id
  LEFT JOIN users vu ON vu.id = f.verified_by
  LEFT JOIN users ru ON ru.id = f.registered_by
`;

router.get('/', authenticate, async (req, res, next) => {
  try {
    const params = [];
    const conditions = [];

    applyGeoScope(req.user, 'f', params, conditions);

    const { search, status, source, zone_id, block_id, cell_id, wia } = req.query;

    if (typeof search === 'string' && search.trim()) {
      params.push(`%${search.trim()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(f.full_name ILIKE ${p} OR f.farmer_code ILIKE ${p} OR f.phone ILIKE ${p} OR f.primary_crops ILIKE ${p} OR COALESCE(f.farmer_group, '') ILIKE ${p} OR COALESCE(f.village_name_text, '') ILIKE ${p})`,
      );
    }

    if (typeof status === 'string' && ['PENDING', 'VERIFIED', 'REJECTED'].includes(status.toUpperCase())) {
      params.push(status.toUpperCase());
      conditions.push(`f.verification_status = $${params.length}`);
    }

    if (typeof source === 'string' && ['OFFICER_ASSISTED', 'USSD', 'WEB_PUBLIC'].includes(source.toUpperCase())) {
      params.push(source.toUpperCase());
      conditions.push(`f.registration_source = $${params.length}`);
    }

    if (isLevel(req.user, 1) && zone_id !== undefined && zone_id !== '') {
      const parsedZone = Number(zone_id);
      if (Number.isInteger(parsedZone) && parsedZone > 0) {
        params.push(parsedZone);
        conditions.push(`f.zone_id = $${params.length}`);
      }
    }

    if (isLevel(req.user, 1, 2) && block_id !== undefined && block_id !== '') {
      const parsedBlock = Number(block_id);
      if (Number.isInteger(parsedBlock) && parsedBlock > 0) {
        params.push(parsedBlock);
        conditions.push(`f.block_id = $${params.length}`);
      }
    }

    if (isLevel(req.user, 1, 2, 3) && cell_id !== undefined && cell_id !== '') {
      const parsedCell = Number(cell_id);
      if (Number.isInteger(parsedCell) && parsedCell > 0) {
        params.push(parsedCell);
        conditions.push(`f.cell_id = $${params.length}`);
      }
    }

    if (wia === 'true') {
      conditions.push('f.is_wia_member = TRUE');
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT ${FARMER_SELECT}
       ${FARMER_JOINS}
       ${whereClause}
       ORDER BY f.created_at DESC`,
      params,
    );

    return res.json({ farmers: result.rows, total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

router.post('/', authenticate, validateOfficerFarmerRegistration, async (req, res, next) => {
  try {
    const body = req.body;
    const normalizedPhone = normalizeNigerianPhone(body.phone);
    if (!normalizedPhone || normalizedPhone.length < 10) {
      return res.status(400).json({
        message: 'Please correct the highlighted registration fields.',
        errors: {
          phone: 'Enter a valid Nigerian phone number (e.g., 08031234567 or +2348031234567)',
        },
      });
    }
    const matchPhone = normalizePhoneNumber(body.phone);
    const normalizedName = normalizeFullName(body.full_name);

    const targetZoneId = body.zone_id ?? (!isLevel(req.user, 1) ? req.user.zone_id : null);
    if (!targetZoneId) {
      return res.status(400).json({
        message: 'Please correct the highlighted registration fields.',
        errors: {
          zone_id: 'Please select an agricultural zone',
        },
      });
    }

    const targetBlockId = body.block_id ?? (isLevel(req.user, 3, 4) ? req.user.block_id : null);
    const targetCellId = body.cell_id ?? (isLevel(req.user, 4) ? req.user.cell_id : null);
    const targetVillageId = body.village_id ?? null;

    const clientUuid = body.client_uuid || null;
    const capturedAt = body.captured_at || null;

    const createdFarmer = await withTransaction(async (client) => {
      if (clientUuid) {
        const existingRes = await client.query(
          `SELECT ${FARMER_SELECT} ${FARMER_JOINS} WHERE f.client_uuid = $1 LIMIT 1`,
          [clientUuid],
        );
        if (existingRes.rowCount > 0) {
          assertRecordInGeoScope(req.user, existingRes.rows[0], 'farmer');
          return existingRes.rows[0];
        }
      }

      if (targetVillageId !== null && targetVillageId !== undefined) {
        const villageCheckRes = await client.query(
          `SELECT v.id, v.name, v.cell_id, c.block_id, b.zone_id
           FROM villages v
           JOIN cells c ON c.id = v.cell_id
           JOIN blocks b ON b.id = c.block_id
           WHERE v.id = $1
           LIMIT 1`,
          [targetVillageId],
        );

        const vRow = villageCheckRes.rows[0];
        if (
          !vRow ||
          Number(vRow.zone_id) !== Number(targetZoneId) ||
          (targetBlockId !== null && Number(vRow.block_id) !== Number(targetBlockId)) ||
          (targetCellId !== null && Number(vRow.cell_id) !== Number(targetCellId))
        ) {
          const err = createHttpError(400, 'Please correct the highlighted registration fields.');
          err.fieldErrors = {
            village_id: 'Selected village does not belong to the chosen LGA / Block.',
          };
          throw err;
        }
      }

      const geo = await validateHierarchyAndScope(client, req.user, {
        zone_id: targetZoneId,
        block_id: targetBlockId,
        cell_id: targetCellId,
        village_id: targetVillageId,
      });

      // Duplicate identity: normalized phone AND normalized full name already exist.
      const duplicateFarmer = await findDuplicateFarmer(client, {
        normalizedPhone: matchPhone,
        normalizedName,
      });
      if (duplicateFarmer) {
        throw createAlreadyRegisteredError(duplicateFarmer);
      }

      const dupPhone = await client.query(
        'SELECT id, farmer_code FROM farmers WHERE phone = $1 OR padp_normalize_phone(phone) = $2 LIMIT 1',
        [normalizedPhone, matchPhone],
      );
      if (dupPhone.rowCount > 0) {
        const err = createHttpError(
          409,
          `A farmer with phone ${normalizedPhone} is already registered (${dupPhone.rows[0].farmer_code})`,
        );
        err.fieldErrors = {
          phone: `Phone ${normalizedPhone} is already registered (${dupPhone.rows[0].farmer_code})`,
        };
        throw err;
      }

      let villageNameText = body.village_name_text ?? null;
      if (villageNameText) {
        if (!geo.block_id) {
          const err = createHttpError(400, 'Please correct the highlighted registration fields.');
          err.fieldErrors = {
            block_id: 'Please select an LGA / Block before entering a village or community.',
            village_name_text: 'Please select an LGA / Block first',
          };
          throw err;
        }

        const blockRes = await client.query(
          'SELECT id, name, lga FROM blocks WHERE id = $1 LIMIT 1',
          [geo.block_id],
        );
        const blockRow = blockRes.rows[0];
        const blockVillagesRes = await client.query(
          `SELECT v.name
           FROM villages v
           JOIN cells c ON c.id = v.cell_id
           WHERE c.block_id = $1`,
          [geo.block_id],
        );
        const dbVillageNames = blockVillagesRes.rows.map((r) => r.name);
        const villageValidation = validateVillageForLga(
          villageNameText,
          blockRow?.lga || blockRow?.name || '',
          dbVillageNames,
        );

        if (!villageValidation.valid) {
          const err = createHttpError(400, 'Please correct the highlighted registration fields.');
          err.fieldErrors = { village_name_text: villageValidation.error };
          throw err;
        }
        villageNameText = villageValidation.canonicalName;
      } else if (geo.village_id) {
        const vRes = await client.query('SELECT name FROM villages WHERE id = $1', [geo.village_id]);
        villageNameText = vRes.rows[0]?.name ?? null;
      }

      const autoVerify = isLevel(req.user, 1, 2, 3);
      const verificationStatus = autoVerify ? 'VERIFIED' : 'PENDING';
      const verifiedBy = autoVerify ? req.user.id : null;
      const verifiedAt = autoVerify ? new Date().toISOString() : null;

      let farmerCode = generateFarmerCode();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const codeCheck = await client.query(
          'SELECT 1 FROM farmers WHERE farmer_code = $1 LIMIT 1',
          [farmerCode],
        );
        if (codeCheck.rowCount === 0) break;
        farmerCode = generateFarmerCode();
      }

      const insertRes = await client.query(
        `INSERT INTO farmers (
           farmer_code, full_name, phone, gender, is_wia_member, farmer_group,
           is_contact_farmer, zone_id, block_id, cell_id, village_id, village_name_text,
           primary_crops, farm_size_hectares, registration_source, verification_status,
           verification_notes, verified_by, verified_at, registered_by, is_demo,
           client_uuid, captured_at, synced_at, sync_source
         )
         VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, $12,
           $13, $14, 'OFFICER_ASSISTED', $15,
           $16, $17, $18, $19, FALSE,
           COALESCE($20::uuid, gen_random_uuid()), COALESCE($21::timestamptz, NOW()), NOW(), 'online'
         )
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [
          farmerCode,
          body.full_name,
          normalizedPhone,
          body.gender,
          body.is_wia_member,
          body.farmer_group ?? null,
          body.is_contact_farmer,
          geo.zone_id,
          geo.block_id,
          geo.cell_id,
          geo.village_id,
          villageNameText,
          body.primary_crops,
          body.farm_size_hectares ?? null,
          verificationStatus,
          autoVerify ? 'Auto-verified upon supervisor registration' : null,
          verifiedBy,
          verifiedAt,
          req.user.id,
          clientUuid,
          capturedAt,
        ],
      );

      if (insertRes.rowCount === 0) {
        if (clientUuid) {
          const existingRes = await client.query(
            `SELECT ${FARMER_SELECT} ${FARMER_JOINS} WHERE f.client_uuid = $1 LIMIT 1`,
            [clientUuid],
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
            `A farmer with phone ${normalizedPhone} is already registered (${phoneOnConflict.rows[0].farmer_code})`,
          );
          err.fieldErrors = {
            phone: `Phone ${normalizedPhone} is already registered (${phoneOnConflict.rows[0].farmer_code})`,
          };
          throw err;
        }

        const err = createHttpError(409, 'This farmer registration has already been received.');
        throw err;
      }

      const newId = insertRes.rows[0].id;
      const fullRes = await client.query(
        `SELECT ${FARMER_SELECT} ${FARMER_JOINS} WHERE f.id = $1`,
        [newId],
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: 'FARMER_REGISTERED',
          entityType: 'FARMER',
          entityId: newId,
          zoneId: geo.zone_id,
          metadata: {
            farmer_code: farmerCode,
            registration_source: 'OFFICER_ASSISTED',
            verification_status: verificationStatus,
            client_uuid: clientUuid,
            sync_source: 'online',
          },
          ipAddress: getClientIp(req),
        },
        client,
      );

      return fullRes.rows[0];
    });

    return res.status(201).json({ farmer: createdFarmer });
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
});

async function handleVerifyFarmer(req, res, next) {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({ error: 'Invalid farmer ID format' });
    }
    const farmerId = idCheck.data;
    const {
      verification_status,
      verification_notes,
      block_id,
      cell_id,
      village_id,
      village_name_text,
    } = req.body;

    const updatedFarmer = await withTransaction(async (client) => {
      const existingRes = await client.query(
        `SELECT id, farmer_code, zone_id, block_id, cell_id, village_id, village_name_text, verification_status
         FROM farmers
         WHERE id = $1
         LIMIT 1`,
        [farmerId],
      );

      if (existingRes.rowCount === 0) {
        throw createHttpError(404, 'Farmer record not found');
      }

      const existing = existingRes.rows[0];
      assertRecordInGeoScope(req.user, existing, 'farmer');

      const nextBlockId = block_id !== undefined ? block_id : existing.block_id;
      const nextCellId = cell_id !== undefined ? cell_id : existing.cell_id;
      const nextVillageId = village_id !== undefined ? village_id : existing.village_id;

      const geo = await validateHierarchyAndScope(client, req.user, {
        zone_id: existing.zone_id,
        block_id: nextBlockId,
        cell_id: nextCellId,
        village_id: nextVillageId,
      });

      let nextVillageText =
        village_name_text !== undefined ? village_name_text : existing.village_name_text;
      if (village_id !== undefined && village_id !== null && village_name_text === undefined) {
        const vRes = await client.query('SELECT name FROM villages WHERE id = $1', [geo.village_id]);
        if (vRes.rowCount > 0) {
          nextVillageText = vRes.rows[0].name;
        }
      }

      await client.query(
        `UPDATE farmers
         SET verification_status = $1,
             verification_notes = $2,
             verified_by = $3,
             verified_at = NOW(),
             block_id = $4,
             cell_id = $5,
             village_id = $6,
             village_name_text = $7,
             updated_at = NOW()
         WHERE id = $8`,
        [
          verification_status,
          verification_notes ?? null,
          req.user.id,
          geo.block_id,
          geo.cell_id,
          geo.village_id,
          nextVillageText,
          farmerId,
        ],
      );

      const fullRes = await client.query(
        `SELECT ${FARMER_SELECT} ${FARMER_JOINS} WHERE f.id = $1`,
        [farmerId],
      );

      await logAudit(
        {
          actorId: req.user.id,
          actorRole: req.user.role,
          action: verification_status === 'VERIFIED' ? 'FARMER_VERIFIED' : 'FARMER_REJECTED',
          entityType: 'FARMER',
          entityId: farmerId,
          zoneId: existing.zone_id,
          metadata: {
            farmer_code: existing.farmer_code,
            previous_status: existing.verification_status,
            verification_status,
            verification_notes: verification_notes ?? null,
            block_id: geo.block_id,
            cell_id: geo.cell_id,
          },
          ipAddress: getClientIp(req),
        },
        client,
      );

      return fullRes.rows[0];
    });

    return res.json({ farmer: updatedFarmer });
  } catch (error) {
    return next(error);
  }
}

router.patch(
  '/:id/verify',
  authenticate,
  requireLevels(1, 2, 3),
  validateBody(verifyFarmerSchema),
  handleVerifyFarmer,
);

router.post(
  '/:id/verify',
  authenticate,
  requireLevels(1, 2, 3),
  validateBody(verifyFarmerSchema),
  handleVerifyFarmer,
);

export default router;
