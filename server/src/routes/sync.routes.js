import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { getClientIp } from '../middleware/audit.js';
import {
  formatJoiFieldErrors,
  publicFarmerRegistrationSchema,
} from '../validators/farmerRegistrationValidator.js';
import { createPublicFarmerRegistration } from '../services/publicFarmerRegistration.js';
import { createExtensionVisit, createVisitSchema } from '../services/extensionVisit.js';

const router = Router();

function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next();
  }
  return authenticate(req, res, next);
}

const capturedAtSchema = z
  .string()
  .trim()
  .refine(
    (value) => /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value)),
    { message: 'capturedAt must be a valid ISO 8601 timestamp' },
  );

const batchItemSchema = z.object({
  id: z.string().uuid('Item id must be a valid UUID'),
  type: z.enum(['farmer_registration', 'field_visit']),
  capturedAt: capturedAtSchema,
  payload: z.object({}).passthrough(),
});

function formatZodError(error) {
  const issue = error?.issues?.[0];
  if (!issue) return 'Invalid item payload';
  const path = Array.isArray(issue.path) && issue.path.length > 0 ? issue.path.join('.') : '';
  return path ? `${path}: ${issue.message}` : issue.message || 'Invalid item payload';
}

async function processFarmerRegistration(item, ipAddress) {
  const { error, value } = publicFarmerRegistrationSchema.validate(item.payload, {
    abortEarly: false,
  });
  if (error) {
    const fieldErrors = formatJoiFieldErrors(error);
    const details = Object.values(fieldErrors).filter(Boolean).join(' • ');
    throw new Error(details || 'Invalid farmer registration payload');
  }

  try {
    await createPublicFarmerRegistration(value, {
      ipAddress,
      clientUuid: item.id,
      capturedAt: item.capturedAt,
      syncSource: 'offline_queue',
    });
    return { status: 'synced' };
  } catch (error) {
    if (error?.code === 'ALREADY_REGISTERED') {
      return {
        status: 'already_registered',
        existingRegistrationId: error.existingRegistrationId ?? null,
      };
    }
    throw error;
  }
}

async function processFieldVisit(item, user, ipAddress) {
  const parsed = createVisitSchema.safeParse(item.payload);
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }

  await createExtensionVisit({
    user,
    body: parsed.data,
    ipAddress,
    clientUuid: item.id,
    capturedAt: item.capturedAt,
    syncSource: 'offline_queue',
  });
}

/**
 * POST /api/sync/batch
 * Accepts queued offline items and processes each independently so one bad
 * record never fails the whole batch. Inserts are idempotent on client_uuid.
 */
router.post('/batch', optionalAuthenticate, async (req, res, next) => {
  try {
    const items = req.body?.items;
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'Request body must include an items array' });
    }
    if (items.length > 100) {
      return res.status(400).json({ error: 'Batch size cannot exceed 100 items' });
    }

    const syncedIds = [];
    const duplicateIds = [];
    const duplicates = [];
    const failedItems = [];
    const ipAddress = getClientIp(req);

    for (const rawItem of items) {
      const rawId =
        rawItem && typeof rawItem === 'object' && typeof rawItem.id === 'string'
          ? rawItem.id
          : '';
      const parsed = batchItemSchema.safeParse(rawItem);
      if (!parsed.success) {
        failedItems.push({ id: rawId, error: formatZodError(parsed.error) });
        continue;
      }

      const item = parsed.data;
      try {
        let result = { status: 'synced' };
        if (item.type === 'farmer_registration') {
          result = await processFarmerRegistration(item, ipAddress);
        } else if (item.type === 'field_visit') {
          if (!req.user) {
            throw new Error('Authentication required to sync field visit records');
          }
          await processFieldVisit(item, req.user, ipAddress);
        } else {
          throw new Error(`Unsupported sync item type: ${item.type}`);
        }

        if (result?.status === 'already_registered') {
          duplicateIds.push(item.id);
          duplicates.push({
            id: item.id,
            status: 'already_registered',
            existingRegistrationId: result.existingRegistrationId ?? null,
          });
          syncedIds.push(item.id);
        } else {
          syncedIds.push(item.id);
        }
      } catch (error) {
        failedItems.push({
          id: item.id,
          error: error?.message || 'Failed to sync item',
        });
      }
    }

    return res.json({ syncedIds, duplicateIds, duplicates, failedItems });
  } catch (error) {
    return next(error);
  }
});

export default router;
