import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { authenticate, requireLevels } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { generateCaseRef, normalizeNigerianPhone } from '../utils/codes.js';
import { getRoleLevel, isLevel } from '../utils/roles.js';
import { createHttpError } from '../utils/scope.js';
import {
  MISSING_API_KEY_ERROR,
  buildEscalationSummary,
  generateExtensionReply,
  generateSpeechAudio,
  parseDataAudio,
  parseDataImage,
} from '../services/aiService.js';

const router = Router();

const aiAssistRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.AI_RATE_LIMIT_MAX || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests from this network. Please wait and try again.' },
});

const aiEscalateRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many escalation requests from this network. Please wait and try again.' },
});

const aiTtsRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Math.max((env.AI_RATE_LIMIT_MAX || 20) * 2, 40),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many audio playback requests from this network. Please wait and try again.' },
});

const optionalId = z.union([z.coerce.number().int().positive(), z.null(), z.literal('')]).optional();
const uuidSchema = z.string().uuid();

const historyItemSchema = z.object({
  role: z.enum(['user', 'assistant', 'model']),
  content: z.string().trim().min(1).max(6000),
});

const assistSchema = z.object({
  message: z.string().trim().max(4000).optional().default(''),
  image: z.string().trim().max(8_000_000).optional().nullable(),
  audio: z.string().trim().max(3_000_000).optional().nullable(),
  mode: z.enum(['farmer', 'vea']).optional().default('farmer'),
  topic: z.enum(['general', 'research', 'customer_care', 'photo_diagnosis']).optional().default('general'),
  language: z.enum(['en', 'ha', 'auto']).optional(),
  history: z.array(historyItemSchema).max(20).optional().default([]),
  farmer_phone: z.string().trim().max(30).optional().nullable(),
  zone_id: optionalId,
  block_id: optionalId,
}).superRefine((val, ctx) => {
  const hasMessage = Boolean(val.message && val.message.trim());
  const hasImage = Boolean(val.image && String(val.image).trim());
  const hasAudio = Boolean(val.audio && String(val.audio).trim());
  if (!hasMessage && !hasImage && !hasAudio) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['message'], message: 'Please enter a question, record a voice note, or upload a crop photo.' });
  }
});

const ttsSchema = z.object({
  text: z.string().trim().min(1, 'Text is required for audio synthesis.').max(2000),
  language: z.enum(['en', 'ha']).optional().default('en'),
});

const escalateSchema = z.object({
  question: z.string().trim().min(3).max(4000),
  ai_reply: z.string().trim().max(6000).optional().nullable(),
  diagnosis: z.record(z.any()).optional().nullable(),
  language: z.enum(['en', 'ha']).optional().default('en'),
  farmer_name: z.string().trim().max(150).optional().nullable(),
  farmer_phone: z.string().trim().max(30).optional().nullable(),
  zone_id: optionalId,
  block_id: optionalId,
  diagnosis_case_id: z.union([z.string().uuid(), z.null(), z.literal('')]).optional(),
  diagnosis_id: z.union([z.string().uuid(), z.null(), z.literal('')]).optional(),
  source: z.enum(['PUBLIC_AI', 'STAFF_AI']).optional().default('PUBLIC_AI'),
});

const updateEscalationSchema = z.object({
  status: z.enum(['PENDING', 'IN_REVIEW', 'RESOLVED']).optional(),
  review_notes: z.string().trim().max(4000).optional().nullable(),
  assigned_officer_id: z.union([z.string().uuid(), z.null()]).optional(),
});

async function optionalAuthenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();
  return authenticate(req, _res, (err) => {
    if (err) return next(err);
    return next();
  });
}

function maybeUser(req) {
  return req.user || null;
}

async function ensureAiTables() {
  // Safe idempotent guard for environments where migrations were not run yet.
  await query(`CREATE TABLE IF NOT EXISTS ai_diagnosis_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_ref VARCHAR(50) NOT NULL UNIQUE,
    source VARCHAR(20) NOT NULL DEFAULT 'PUBLIC' CHECK (source IN ('PUBLIC','STAFF')),
    mode VARCHAR(10) NOT NULL DEFAULT 'farmer' CHECK (mode IN ('farmer','vea')),
    language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (language IN ('en','ha')),
    farmer_phone VARCHAR(30),
    farmer_name VARCHAR(150),
    zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    question TEXT,
    ai_reply TEXT,
    diagnosis_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    image_mime_type VARCHAR(50),
    image_size_bytes INTEGER CHECK (image_size_bytes IS NULL OR image_size_bytes >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','IN_REVIEW','RESOLVED')),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    review_notes TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS ai_escalation_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_ref VARCHAR(50) NOT NULL UNIQUE,
    diagnosis_case_id UUID REFERENCES ai_diagnosis_cases(id) ON DELETE SET NULL,
    farmer_phone VARCHAR(30),
    farmer_name VARCHAR(150),
    zone_id INTEGER REFERENCES zones(id) ON DELETE SET NULL,
    block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
    preferred_language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','ha')),
    question TEXT NOT NULL,
    ai_response_summary TEXT NOT NULL,
    diagnosis_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','IN_REVIEW','RESOLVED')),
    source VARCHAR(20) NOT NULL DEFAULT 'PUBLIC_AI' CHECK (source IN ('PUBLIC_AI','STAFF_AI')),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_officer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    review_notes TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await query(`CREATE INDEX IF NOT EXISTS idx_ai_diagnosis_cases_status ON ai_diagnosis_cases (status)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_ai_diagnosis_cases_zone_id ON ai_diagnosis_cases (zone_id)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_ai_diagnosis_cases_created_at ON ai_diagnosis_cases (created_at DESC)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_ai_escalation_cases_status ON ai_escalation_cases (status)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_ai_escalation_cases_zone_id ON ai_escalation_cases (zone_id)`);
  await query(`CREATE INDEX IF NOT EXISTS idx_ai_escalation_cases_created_at ON ai_escalation_cases (created_at DESC)`);
}

let aiTablesEnsured = false;
async function ensureAiTablesOnce() {
  if (aiTablesEnsured) return;
  await ensureAiTables();
  aiTablesEnsured = true;
}

function sanitizeDiagnosisForStorage(diagnosis) {
  if (!diagnosis || typeof diagnosis !== 'object' || Array.isArray(diagnosis)) return {};
  return diagnosis;
}

function cleanOptionalId(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const GEO_CACHE_TTL_MS = 300_000;
let geoRefCache = null;
let geoRefCachedAt = 0;

async function getCachedGeoReference() {
  const now = Date.now();
  if (geoRefCache && now - geoRefCachedAt < GEO_CACHE_TTL_MS) {
    return geoRefCache;
  }
  const [zonesRes, blocksRes] = await Promise.all([
    query('SELECT id FROM zones'),
    query('SELECT id, zone_id FROM blocks'),
  ]);
  const zoneIds = new Set(zonesRes.rows.map((r) => Number(r.id)));
  const blockToZone = new Map(blocksRes.rows.map((r) => [Number(r.id), Number(r.zone_id)]));
  geoRefCache = { zoneIds, blockToZone };
  geoRefCachedAt = now;
  return geoRefCache;
}

/**
 * Validates zone_id and block_id referential integrity and enforces AI table
 * geographic scope (zone_id / block_id only — ai_diagnosis_cases and
 * ai_escalation_cases do not have a cell_id column).
 */
async function validateAiGeoScope(user, { zone_id = null, block_id = null } = {}) {
  const zoneId = cleanOptionalId(zone_id);
  const blockId = cleanOptionalId(block_id);

  if (zoneId !== null || blockId !== null) {
    const { zoneIds, blockToZone } = await getCachedGeoReference();
    if (zoneId !== null && !zoneIds.has(zoneId)) {
      throw createHttpError(400, 'Selected zone does not exist');
    }

    if (blockId !== null) {
      if (zoneId === null) {
        throw createHttpError(400, 'zone_id is required when block_id is provided');
      }
      if (!blockToZone.has(blockId)) {
        throw createHttpError(400, 'Selected block does not exist');
      }
      if (blockToZone.get(blockId) !== zoneId) {
        throw createHttpError(400, 'Selected block does not belong to the specified zone');
      }
    }
  }

  const userLevel = user ? getRoleLevel(user.role) : null;
  if (user && userLevel !== 1) {
    if (!user.zone_id) {
      throw createHttpError(403, 'Your account is not assigned to an operational zone');
    }
    if (zoneId !== null && zoneId !== Number(user.zone_id)) {
      throw createHttpError(403, 'Access denied: cannot access outside your assigned zone');
    }
    if ((userLevel === 3 || userLevel === 4) && user.block_id) {
      if (blockId !== null && blockId !== Number(user.block_id)) {
        throw createHttpError(403, 'Access denied: cannot access outside your assigned block');
      }
    }
  }

  return { zone_id: zoneId, block_id: blockId };
}

function assertEscalationAccess(user, existing) {
  if (!user) {
    throw createHttpError(401, 'Authentication required');
  }
  const userLevel = getRoleLevel(user.role);
  if (userLevel === 1) {
    return;
  }

  const existingZoneId = existing.zone_id != null ? Number(existing.zone_id) : null;
  const existingBlockId = existing.block_id != null ? Number(existing.block_id) : null;
  const userZoneId = user.zone_id != null ? Number(user.zone_id) : null;
  const userBlockId = user.block_id != null ? Number(user.block_id) : null;

  if (userLevel === 2) {
    if (userZoneId !== null && (existingZoneId === userZoneId || existingZoneId === null)) {
      return;
    }
    throw createHttpError(403, 'Access denied: escalation case is outside your assigned zone');
  }

  if (userLevel === 3 || userLevel === 4) {
    if (userBlockId !== null) {
      const inAssignedBlock = existingBlockId !== null && existingBlockId === userBlockId;
      const unassignedBlockInScope =
        existingBlockId === null && (existingZoneId === userZoneId || existingZoneId === null);
      if (inAssignedBlock || unassignedBlockInScope) {
        return;
      }
      throw createHttpError(403, 'Access denied: escalation case is outside your assigned block');
    }
    if (userLevel === 4 && userZoneId !== null && (existingZoneId === userZoneId || existingZoneId === null)) {
      return;
    }
    throw createHttpError(403, 'Access denied: escalation case is outside your assigned block');
  }

  throw createHttpError(403, 'Insufficient permissions for this escalation case');
}

router.post('/assist', aiAssistRateLimiter, optionalAuthenticate, validateBody(assistSchema), async (req, res, next) => {
  try {
    const user = maybeUser(req);
    const body = req.body;
    const mode = body.mode === 'vea' ? 'vea' : 'farmer';

    if (mode === 'vea' && !user) {
      return res.status(401).json({ error: 'Authentication required for VEA research mode' });
    }

    const parsedImage = body.image ? parseDataImage(body.image) : null;
    if (parsedImage?.error) {
      return res.status(400).json({ error: parsedImage.error });
    }

    const parsedAudio = body.audio ? parseDataAudio(body.audio) : null;
    if (parsedAudio?.error) {
      return res.status(400).json({ error: parsedAudio.error });
    }

    if (!env.GEMINI_API_KEY) {
      return res.status(503).json({ error: MISSING_API_KEY_ERROR });
    }

    const zoneId = cleanOptionalId(body.zone_id) ?? (user?.zone_id ? Number(user.zone_id) : null);
    const blockId = cleanOptionalId(body.block_id) ?? (user?.block_id ? Number(user.block_id) : null);
    await validateAiGeoScope(user, { zone_id: zoneId, block_id: blockId });

    const normalizedPhone = body.farmer_phone ? normalizeNigerianPhone(body.farmer_phone) : null;
    const aiResult = await generateExtensionReply({
      message: body.message,
      imageDataUrl: body.image || null,
      audioDataUrl: body.audio || null,
      mode,
      topic: body.topic || 'general',
      language: body.language,
      history: body.history,
    });

    const caseRef = generateCaseRef('AID');
    const diagnosisJson = aiResult.diagnosis ? aiResult.diagnosis : {};
    const source = user ? 'STAFF' : 'PUBLIC';

    let diagnosisCaseId = null;
    try {
      await ensureAiTablesOnce();
      const insertRes = await query(
        `INSERT INTO ai_diagnosis_cases (
           case_ref, source, mode, language, farmer_phone, zone_id, block_id,
           question, ai_reply, diagnosis_json, image_mime_type, image_size_bytes, created_by
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13)
         RETURNING id`,
        [
          caseRef,
          source,
          aiResult.mode,
          aiResult.language,
          normalizedPhone || null,
          zoneId,
          blockId,
          body.message || null,
          aiResult.reply,
          JSON.stringify(diagnosisJson),
          parsedImage?.mimeType || null,
          parsedImage?.size || null,
          user?.id || null,
        ],
      );
      diagnosisCaseId = insertRes.rows[0]?.id || null;

      await logAudit({
        actorId: user?.id || null,
        actorRole: user?.role || 'PUBLIC_FARMER',
        action: 'AI_ASSIST_REQUESTED',
        entityType: 'AI_DIAGNOSIS_CASE',
        entityId: diagnosisCaseId,
        zoneId,
        metadata: {
          case_ref: caseRef,
          mode: aiResult.mode,
          language: aiResult.language,
          has_image: Boolean(parsedImage?.data),
          image_size_bytes: parsedImage?.size || null,
        },
        ipAddress: getClientIp(req),
      });
    } catch (dbErr) {
      // Do not fail the user response if logging/storage fails; return AI answer.
      console.error('AI assist logging failed:', dbErr.message);
    }

    return res.json({
      ...aiResult,
      case_ref: caseRef,
      diagnosis_id: diagnosisCaseId,
      diagnosis_case_id: diagnosisCaseId,
    });
  } catch (error) {
    const publicError = error?.publicMessage || error?.message;
    if (error?.status === 503) {
      console.error('[PADP AI Route 503]', publicError || error);
      return res.status(503).json({
        error: publicError || MISSING_API_KEY_ERROR,
      });
    }
    if (error?.status === 400) {
      return res.status(400).json({ error: publicError || 'Invalid AI request.' });
    }
    if (error?.status) {
      console.error(`[PADP AI Route ${error.status}]`, publicError || error);
      return res.status(error.status).json({
        error: publicError || 'PADP AI could not process this request right now. Please try again.',
      });
    }
    console.error('[PADP AI Route Error]', publicError || error);
    return res.status(502).json({
      error: publicError
        ? `PADP AI request failed: ${String(publicError).slice(0, 200)}`
        : 'PADP AI could not process this request right now. Please try again.',
    });
  }
});

router.post('/tts', aiTtsRateLimiter, validateBody(ttsSchema), async (req, res) => {
  try {
    if (!env.GEMINI_API_KEY) {
      return res.status(503).json({ error: MISSING_API_KEY_ERROR });
    }
    const { text, language } = req.body;
    const audioResult = await generateSpeechAudio({ text, language });
    return res.status(200).json(audioResult);
  } catch (error) {
    const publicError = error?.publicMessage || error?.message;
    const status = Number.isInteger(error?.status) ? error.status : 502;
    console.error(`[PADP AI TTS Route ${status}]`, publicError || error);
    return res.status(status).json({
      error: publicError || 'PADP AI audio synthesis failed. Please try again.',
    });
  }
});

router.post('/escalate', aiEscalateRateLimiter, optionalAuthenticate, validateBody(escalateSchema), async (req, res, next) => {
  try {
    await ensureAiTablesOnce();
    const user = maybeUser(req);
    const body = req.body;
    const normalizedPhone = body.farmer_phone ? normalizeNigerianPhone(body.farmer_phone) : null;
    const zoneId = cleanOptionalId(body.zone_id) ?? (user?.zone_id ? Number(user.zone_id) : null);
    const blockId = cleanOptionalId(body.block_id) ?? (user?.block_id ? Number(user.block_id) : null);

    await validateAiGeoScope(user, { zone_id: zoneId, block_id: blockId });

    const summary = buildEscalationSummary({
      question: body.question,
      aiReply: body.ai_reply,
      diagnosis: body.diagnosis,
    });

    const rawDiagnosisId = body.diagnosis_case_id || body.diagnosis_id || null;
    const diagnosisCaseId = rawDiagnosisId && uuidSchema.safeParse(rawDiagnosisId).success
      ? rawDiagnosisId
      : null;

    const created = await withTransaction(async (client) => {
      if (diagnosisCaseId) {
        const diagRes = await client.query('SELECT id, zone_id, block_id FROM ai_diagnosis_cases WHERE id = $1 LIMIT 1', [diagnosisCaseId]);
        if (diagRes.rowCount === 0) {
          throw createHttpError(400, 'Referenced diagnosis case was not found.');
        }
      }

      const caseRef = generateCaseRef('ESC');
      const insertRes = await client.query(
        `INSERT INTO ai_escalation_cases (
           case_ref, diagnosis_case_id, farmer_phone, farmer_name, zone_id, block_id,
           preferred_language, question, ai_response_summary, diagnosis_json, status, source, created_by
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,'PENDING',$11,$12)
         RETURNING *`,
        [
          caseRef,
          diagnosisCaseId,
          normalizedPhone || null,
          body.farmer_name || null,
          zoneId,
          blockId,
          body.language || 'en',
          body.question,
          summary,
          JSON.stringify(sanitizeDiagnosisForStorage(body.diagnosis)),
          body.source || (user ? 'STAFF_AI' : 'PUBLIC_AI'),
          user?.id || null,
        ],
      );

      const row = insertRes.rows[0];
      await logAudit({
        actorId: user?.id || null,
        actorRole: user?.role || 'PUBLIC_FARMER',
        action: 'AI_CASE_ESCALATED',
        entityType: 'AI_ESCALATION_CASE',
        entityId: row.id,
        zoneId,
        metadata: {
          case_ref: row.case_ref,
          diagnosis_case_id: diagnosisCaseId,
          source: row.source,
          has_phone: Boolean(normalizedPhone),
        },
        ipAddress: getClientIp(req),
      }, client);

      return row;
    });

    return res.status(201).json({
      case: {
        id: created.id,
        case_ref: created.case_ref,
        status: created.status,
        created_at: created.created_at,
      },
      message: 'Case logged for Block VEA review.',
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/escalations', authenticate, requireLevels(1, 2, 3, 4), async (req, res, next) => {
  try {
    await ensureAiTablesOnce();
    const params = [];
    const conditions = [];
    const includeUnassigned = String(req.query.include_unassigned ?? 'true').toLowerCase() !== 'false';

    if (isLevel(req.user, 2)) {
      if (!req.user.zone_id) {
        conditions.push('1 = 0');
      } else {
        params.push(Number(req.user.zone_id));
        const zIdx = params.length;
        conditions.push(includeUnassigned ? `(e.zone_id = $${zIdx} OR e.zone_id IS NULL)` : `e.zone_id = $${zIdx}`);
      }
    } else if (isLevel(req.user, 3, 4)) {
      if (!req.user.zone_id) {
        conditions.push('1 = 0');
      } else if (req.user.block_id) {
        params.push(Number(req.user.zone_id));
        const zIdx = params.length;
        params.push(Number(req.user.block_id));
        const bIdx = params.length;
        conditions.push(
          includeUnassigned
            ? `((e.zone_id = $${zIdx} AND (e.block_id = $${bIdx} OR e.block_id IS NULL)) OR e.zone_id IS NULL)`
            : `(e.zone_id = $${zIdx} AND e.block_id = $${bIdx})`,
        );
      } else if (isLevel(req.user, 3)) {
        conditions.push('1 = 0');
      } else {
        params.push(Number(req.user.zone_id));
        const zIdx = params.length;
        conditions.push(includeUnassigned ? `(e.zone_id = $${zIdx} OR e.zone_id IS NULL)` : `e.zone_id = $${zIdx}`);
      }
    }

    if (typeof req.query.status === 'string' && ['PENDING', 'IN_REVIEW', 'RESOLVED'].includes(req.query.status.toUpperCase())) {
      params.push(req.query.status.toUpperCase());
      conditions.push(`e.status = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT
         e.id, e.case_ref, e.farmer_name, e.farmer_phone,
         e.zone_id, z.name AS zone_name,
         e.block_id, b.name AS block_name,
         e.preferred_language, e.question, e.ai_response_summary, e.diagnosis_json,
         e.status, e.source, e.review_notes, e.resolved_at,
         e.created_at, e.updated_at,
         e.assigned_officer_id, u.full_name AS assigned_officer_name
       FROM ai_escalation_cases e
       LEFT JOIN zones z ON z.id = e.zone_id
       LEFT JOIN blocks b ON b.id = e.block_id
       LEFT JOIN users u ON u.id = e.assigned_officer_id
       ${where}
       ORDER BY CASE e.status WHEN 'PENDING' THEN 0 WHEN 'IN_REVIEW' THEN 1 ELSE 2 END, e.created_at DESC
       LIMIT 200`,
      params,
    );

    return res.json({ cases: result.rows, total: result.rowCount });
  } catch (error) {
    return next(error);
  }
});

router.patch('/escalations/:id', authenticate, requireLevels(1, 2, 3, 4), validateBody(updateEscalationSchema), async (req, res, next) => {
  try {
    await ensureAiTablesOnce();
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) return res.status(400).json({ error: 'Invalid case ID format' });
    const caseId = idCheck.data;
    const { status, review_notes, assigned_officer_id } = req.body;

    const updated = await withTransaction(async (client) => {
      const existingRes = await client.query('SELECT * FROM ai_escalation_cases WHERE id = $1 LIMIT 1', [caseId]);
      if (existingRes.rowCount === 0) throw createHttpError(404, 'Escalation case not found');
      const existing = existingRes.rows[0];
      assertEscalationAccess(req.user, existing);

      const nextStatus = status ?? existing.status;
      const nextNotes = review_notes !== undefined ? review_notes : existing.review_notes;
      const nextAssigned =
        assigned_officer_id !== undefined
          ? assigned_officer_id
          : existing.assigned_officer_id || req.user.id;

      if (nextAssigned) {
        const officerRes = await client.query('SELECT id FROM users WHERE id = $1 AND is_active = TRUE LIMIT 1', [nextAssigned]);
        if (officerRes.rowCount === 0) throw createHttpError(400, 'Assigned officer not found or inactive');
      }

      const resolvedAt = nextStatus === 'RESOLVED' ? (existing.resolved_at || new Date().toISOString()) : null;
      const upd = await client.query(
        `UPDATE ai_escalation_cases
         SET status = $1, review_notes = $2, assigned_officer_id = $3, resolved_at = $4, updated_at = NOW()
         WHERE id = $5 RETURNING *`,
        [nextStatus, nextNotes, nextAssigned, resolvedAt, caseId],
      );

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'AI_CASE_REVIEW_UPDATED',
        entityType: 'AI_ESCALATION_CASE',
        entityId: caseId,
        zoneId: existing.zone_id,
        metadata: { case_ref: existing.case_ref, status: nextStatus },
        ipAddress: getClientIp(req),
      }, client);

      return upd.rows[0];
    });

    return res.json({ case: updated });
  } catch (error) {
    return next(error);
  }
});

export default router;
