import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { authenticate, requireLevels } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { generateFarmerCode, generateQueryRef, normalizeNigerianPhone } from '../utils/codes.js';
import { isLevel } from '../utils/roles.js';

const router = Router();

const SUPPORT_CATEGORIES = [
  'Pest & Disease Diagnostics',
  'Agronomic & Crop Advice',
  'Post-Harvest Handling',
  'Extension Visit Request',
];

const simulateSchema = z.object({
  sessionId: z.string().trim().min(1).max(120).optional().default('SIM-SESSION'),
  phoneNumber: z.string().trim().min(7).max(30),
  serviceCode: z.string().trim().max(50).optional().default('*384*7237#'),
  text: z.string().max(500).optional().default(''),
});

function timingSafeSecretMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function getZonesList() {
  const res = await query('SELECT id, name FROM zones ORDER BY id ASC');
  return res.rows;
}

function formatNumberedList(items, labelFn) {
  return items.map((item, idx) => `${idx + 1}. ${labelFn(item)}`).join('\n');
}

export async function processUssdSession({
  sessionId,
  phoneNumber,
  serviceCode = '*384*7237#',
  text = '',
  ipAddress = null,
}) {
  const normalizedPhone = normalizeNigerianPhone(phoneNumber);
  const cleanSessionId = String(sessionId || 'USSD-SESSION').trim().slice(0, 120);
  const cleanServiceCode = String(serviceCode || '*384*7237#').trim().slice(0, 50);
  const rawInput = String(text ?? '').trim();
  const parts = rawInput === '' ? [] : rawInput.split('*').map((segment) => segment.trim());

  let responseText = 'END Invalid selection. Please dial again to use PADP.';

  if (!normalizedPhone || normalizedPhone.length < 10) {
    responseText = 'END Invalid phone number detected. Please try again.';
  } else if (parts.length === 0) {
    responseText = [
      'CON Welcome to PADP (Plateau State)',
      '1. Register as a Farmer',
      '2. Request Extension Visit / Help',
      '3. Check My Registration Status',
      '4. Active PADP Programmes',
    ].join('\n');
  } else {
    const rootOption = parts[0];

    if (rootOption === '1') {
      const existingRes = await query(
        'SELECT farmer_code, full_name, verification_status FROM farmers WHERE phone = $1 LIMIT 1',
        [normalizedPhone],
      );

      if (existingRes.rowCount > 0) {
        const existing = existingRes.rows[0];
        responseText = `END Phone ${normalizedPhone} is already registered as ${existing.full_name} (${existing.farmer_code}, Status: ${existing.verification_status}).`;
      } else if (parts.length === 1) {
        responseText = 'CON Farmer Registration\nEnter your Full Name:';
      } else if (parts.length === 2) {
        const fullName = parts[1];
        if (fullName.length < 2) {
          responseText = 'END Full name is too short. Please dial again to register.';
        } else {
          const zones = await getZonesList();
          responseText = `CON Select your Agricultural Zone:\n${formatNumberedList(zones, (z) => z.name)}`;
        }
      } else if (parts.length === 3) {
        const zones = await getZonesList();
        const zoneIdx = Number(parts[2]) - 1;
        if (!Number.isInteger(zoneIdx) || zoneIdx < 0 || zoneIdx >= zones.length) {
          responseText = 'END Invalid zone selected. Please dial again.';
        } else {
          responseText = 'CON Enter your Village or Community name:';
        }
      } else if (parts.length === 4) {
        const villageText = parts[3];
        if (villageText.length < 2) {
          responseText = 'END Village name is too short. Please dial again.';
        } else {
          responseText = 'CON Enter your Primary Crop(s) (e.g., Irish Potato, Maize, Acha):';
        }
      } else {
        const fullName = parts[1].slice(0, 150);
        const zones = await getZonesList();
        const zoneIdx = Number(parts[2]) - 1;
        const villageText = parts[3].slice(0, 150);
        const primaryCrops = parts.slice(4).join(' ').trim().slice(0, 300);

        if (!Number.isInteger(zoneIdx) || zoneIdx < 0 || zoneIdx >= zones.length) {
          responseText = 'END Invalid zone selected. Please dial again.';
        } else if (fullName.length < 2 || villageText.length < 2 || primaryCrops.length < 2) {
          responseText = 'END Incomplete registration details. Please dial again.';
        } else {
          const selectedZone = zones[zoneIdx];
          const saved = await withTransaction(async (client) => {
            const dupCheck = await client.query(
              'SELECT farmer_code FROM farmers WHERE phone = $1 LIMIT 1',
              [normalizedPhone],
            );
            if (dupCheck.rowCount > 0) {
              return { duplicate: true, farmer_code: dupCheck.rows[0].farmer_code };
            }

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
                 farmer_code, full_name, phone, gender, is_wia_member, is_contact_farmer,
                 zone_id, village_name_text, primary_crops,
                 registration_source, verification_status, is_demo
               )
               VALUES ($1, $2, $3, 'Not Specified', FALSE, FALSE, $4, $5, $6, 'USSD', 'PENDING', FALSE)
               RETURNING id, farmer_code`,
              [farmerCode, fullName, normalizedPhone, selectedZone.id, villageText, primaryCrops],
            );

            await logAudit(
              {
                actorId: null,
                actorRole: 'USSD_FARMER',
                action: 'FARMER_REGISTERED_USSD',
                entityType: 'FARMER',
                entityId: insertRes.rows[0].id,
                zoneId: selectedZone.id,
                metadata: {
                  farmer_code: insertRes.rows[0].farmer_code,
                  phone: normalizedPhone,
                  village: villageText,
                  primary_crops: primaryCrops,
                },
                ipAddress,
              },
              client,
            );

            return { duplicate: false, farmer_code: insertRes.rows[0].farmer_code };
          });

          if (saved.duplicate) {
            responseText = `END You are already registered with PADP (${saved.farmer_code}).`;
          } else {
            responseText = `END Registration received for ${fullName}! Your PADP ID is ${saved.farmer_code} (Status: PENDING verification in ${selectedZone.name}).`;
          }
        }
      }
    } else if (rootOption === '2') {
      if (parts.length === 1) {
        const zones = await getZonesList();
        responseText = `CON Request Extension Help\nSelect your Agricultural Zone:\n${formatNumberedList(zones, (z) => z.name)}`;
      } else if (parts.length === 2) {
        const zones = await getZonesList();
        const zoneIdx = Number(parts[1]) - 1;
        if (!Number.isInteger(zoneIdx) || zoneIdx < 0 || zoneIdx >= zones.length) {
          responseText = 'END Invalid zone selected. Please dial again.';
        } else {
          responseText = `CON Select Issue Category:\n${formatNumberedList(SUPPORT_CATEGORIES, (c) => c)}`;
        }
      } else if (parts.length === 3) {
        const catIdx = Number(parts[2]) - 1;
        if (!Number.isInteger(catIdx) || catIdx < 0 || catIdx >= SUPPORT_CATEGORIES.length) {
          responseText = 'END Invalid issue category selected. Please dial again.';
        } else {
          responseText = 'CON Enter a short description of your farm issue or visit request:';
        }
      } else {
        const zones = await getZonesList();
        const zoneIdx = Number(parts[1]) - 1;
        const catIdx = Number(parts[2]) - 1;
        const description = parts.slice(3).join(' ').trim().slice(0, 1000);

        if (
          !Number.isInteger(zoneIdx) ||
          zoneIdx < 0 ||
          zoneIdx >= zones.length ||
          !Number.isInteger(catIdx) ||
          catIdx < 0 ||
          catIdx >= SUPPORT_CATEGORIES.length ||
          description.length < 3
        ) {
          responseText = 'END Invalid or incomplete help request. Please dial again.';
        } else {
          const selectedZone = zones[zoneIdx];
          const category = SUPPORT_CATEGORIES[catIdx];

          const created = await withTransaction(async (client) => {
            const farmerRes = await client.query(
              'SELECT id, full_name, block_id, cell_id FROM farmers WHERE phone = $1 LIMIT 1',
              [normalizedPhone],
            );
            const linkedFarmer = farmerRes.rows[0] ?? null;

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
                 source, status
               )
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'USSD', 'OPEN')
               RETURNING id, query_ref`,
              [
                queryRef,
                linkedFarmer?.id ?? null,
                normalizedPhone,
                linkedFarmer?.full_name ?? null,
                selectedZone.id,
                linkedFarmer?.block_id ?? null,
                linkedFarmer?.cell_id ?? null,
                category,
                description,
              ],
            );

            await logAudit(
              {
                actorId: null,
                actorRole: 'USSD_FARMER',
                action: 'FARMER_QUERY_USSD',
                entityType: 'FARMER_QUERY',
                entityId: insertRes.rows[0].id,
                zoneId: selectedZone.id,
                metadata: {
                  query_ref: insertRes.rows[0].query_ref,
                  phone: normalizedPhone,
                  category,
                },
                ipAddress,
              },
              client,
            );

            return insertRes.rows[0];
          });

          responseText = `END Help request logged! Ref: ${created.query_ref}. A ${selectedZone.name} extension officer will contact you soon.`;
        }
      }
    } else if (rootOption === '3') {
      const farmerRes = await query(
        `SELECT f.farmer_code, f.full_name, f.verification_status, f.primary_crops, z.name AS zone_name
         FROM farmers f
         JOIN zones z ON z.id = f.zone_id
         WHERE f.phone = $1
         LIMIT 1`,
        [normalizedPhone],
      );

      if (farmerRes.rowCount === 0) {
        responseText = `END No PADP farmer registration found for ${normalizedPhone}. Dial again and select 1 to register.`;
      } else {
        const farmer = farmerRes.rows[0];
        responseText = `END PADP Farmer Status:\nName: ${farmer.full_name}\nID: ${farmer.farmer_code}\nStatus: ${farmer.verification_status}\nZone: ${farmer.zone_name}`;
      }
    } else if (rootOption === '4') {
      const progRes = await query(
        `SELECT p.title, COALESCE(z.name, 'State-wide') AS scope_name
         FROM programmes p
         LEFT JOIN zones z ON z.id = p.zone_id
         WHERE p.status = 'ACTIVE'
         ORDER BY p.start_date ASC NULLS LAST, p.created_at DESC
         LIMIT 3`,
      );

      if (progRes.rowCount === 0) {
        responseText = 'END There are currently no active PADP programmes. Please check back later.';
      } else {
        const list = formatNumberedList(
          progRes.rows,
          (p) => `${p.title} (${p.scope_name})`,
        );
        responseText = `END Active PADP Programmes:\n${list}`;
      }
    }
  }

  const isTerminal = responseText.startsWith('END ');

  await query(
    `INSERT INTO ussd_logs (session_id, phone_number, service_code, input_text, response_text, is_terminal)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      cleanSessionId,
      normalizedPhone || String(phoneNumber || '').slice(0, 30),
      cleanServiceCode,
      rawInput,
      responseText,
      isTerminal,
    ],
  );

  return {
    raw: responseText,
    type: isTerminal ? 'END' : 'CON',
    message: responseText.replace(/^(CON|END)\s+/, ''),
  };
}

router.post('/callback', async (req, res, next) => {
  try {
    const webhookSecret = env.USSD_WEBHOOK_SECRET?.trim();
    const providedSecret = req.headers['x-ussd-secret'];

    if (!env.allowPublicUssdCallback) {
      if (!webhookSecret || !timingSafeSecretMatch(providedSecret, webhookSecret)) {
        return res.status(403).type('text/plain').send('END Unauthorized USSD callback');
      }
    } else if (webhookSecret && !timingSafeSecretMatch(providedSecret, webhookSecret)) {
      return res.status(403).type('text/plain').send('END Invalid USSD webhook secret');
    }

    const { sessionId, phoneNumber, serviceCode, text } = req.body ?? {};
    const outcome = await processUssdSession({
      sessionId,
      phoneNumber,
      serviceCode,
      text,
      ipAddress: getClientIp(req),
    });

    return res.status(200).type('text/plain; charset=utf-8').send(outcome.raw);
  } catch (error) {
    return next(error);
  }
});

router.post('/simulate', authenticate, validateBody(simulateSchema), async (req, res, next) => {
  try {
    const { sessionId, phoneNumber, serviceCode, text } = req.body;
    const outcome = await processUssdSession({
      sessionId,
      phoneNumber,
      serviceCode,
      text,
      ipAddress: getClientIp(req),
    });

    return res.json(outcome);
  } catch (error) {
    return next(error);
  }
});

router.get('/logs', authenticate, requireLevels(1, 2), async (req, res, next) => {
  try {
    if (isLevel(req.user, 2)) {
      if (!req.user.zone_id) {
        return res.json({ logs: [], total: 0 });
      }
      const result = await query(
        `SELECT ul.id, ul.session_id, ul.phone_number, ul.service_code, ul.input_text, ul.response_text, ul.is_terminal, ul.created_at
         FROM ussd_logs ul
         WHERE EXISTS (
           SELECT 1
           FROM farmers f
           WHERE f.phone = ul.phone_number AND f.zone_id = $1
         )
         OR EXISTS (
           SELECT 1
           FROM farmer_queries fq
           WHERE fq.farmer_phone = ul.phone_number AND fq.zone_id = $1
         )
         ORDER BY ul.created_at DESC
         LIMIT 40`,
        [req.user.zone_id],
      );
      return res.json({ logs: result.rows, total: result.rowCount });
    }

    const result = await query(
      `SELECT id, session_id, phone_number, service_code, input_text, response_text, is_terminal, created_at
       FROM ussd_logs
       ORDER BY created_at DESC
       LIMIT 40`,
    );

    return res.json({ logs: result.rows, total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

export default router;
