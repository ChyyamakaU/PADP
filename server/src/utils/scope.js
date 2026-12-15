import { query as defaultQuery } from '../config/db.js';
import { getRoleLevel } from './roles.js';

export function createHttpError(status, message, details) {
  const err = new Error(message);
  err.status = status;
  if (details !== undefined) {
    err.details = details;
  }
  return err;
}

/**
 * Appends parameterized geographic isolation conditions to SQL queries for the 4-tier hierarchy:
 * - Level 1 (PM / HQ_ADMIN / PROGRAMME_MANAGER): state-wide (no geographic filter)
 * - Level 2 (ZONAL_MANAGER / ZONAL_SUPERVISOR): strictly assigned zone_id
 * - Level 3 (BLOCK_SUPERVISOR): strictly assigned zone_id + block_id (all cells/villages in block)
 * - Level 4 (FIELD_OFFICER / VEA): strictly assigned zone_id + block_id + cell_id
 */
export function applyGeoScope(user, alias, params, conditions) {
  if (!user) {
    conditions.push('1 = 0');
    return;
  }

  const level = getRoleLevel(user.role);
  if (level === 1) {
    return;
  }

  const prefix = alias ? `${alias}.` : '';

  if (level === 2) {
    if (!user.zone_id) {
      conditions.push('1 = 0');
      return;
    }
    params.push(user.zone_id);
    conditions.push(`${prefix}zone_id = $${params.length}`);
    return;
  }

  if (level === 3) {
    if (!user.zone_id || !user.block_id) {
      conditions.push('1 = 0');
      return;
    }
    params.push(user.zone_id);
    conditions.push(`${prefix}zone_id = $${params.length}`);
    params.push(user.block_id);
    conditions.push(`${prefix}block_id = $${params.length}`);
    return;
  }

  if (level === 4) {
    if (!user.zone_id || (!user.block_id && !user.cell_id)) {
      conditions.push('1 = 0');
      return;
    }
    params.push(user.zone_id);
    conditions.push(`${prefix}zone_id = $${params.length}`);

    if (user.block_id) {
      params.push(user.block_id);
      conditions.push(`${prefix}block_id = $${params.length}`);
    }

    if (user.cell_id) {
      params.push(user.cell_id);
      conditions.push(`${prefix}cell_id = $${params.length}`);
    }
    return;
  }

  conditions.push('1 = 0');
}

/**
 * Verifies a fetched record strictly falls within the authenticated user's geographic scope.
 * Optionally allows ownership match via `ownerId` (e.g. an officer updating their own visit).
 */
export function assertRecordInGeoScope(
  user,
  record,
  entityLabel = 'record',
  { ownerId = null } = {},
) {
  if (!user) {
    throw createHttpError(401, 'Authentication required');
  }
  const level = getRoleLevel(user.role);
  if (!level) {
    throw createHttpError(403, 'Insufficient permissions');
  }
  if (level === 1) {
    return;
  }
  if (ownerId && user.id && ownerId === user.id) {
    return;
  }
  if (!user.zone_id || Number(record.zone_id) !== Number(user.zone_id)) {
    throw createHttpError(403, `Access denied: ${entityLabel} is outside your assigned zone`);
  }
  if (level === 3) {
    if (!user.block_id || record.block_id == null || Number(record.block_id) !== Number(user.block_id)) {
      throw createHttpError(403, `Access denied: ${entityLabel} is outside your assigned block`);
    }
  }
  if (level === 4) {
    if (!user.block_id && !user.cell_id) {
      throw createHttpError(403, 'Your account is not assigned to an operational cell');
    }
    if (user.block_id && (record.block_id == null || Number(record.block_id) !== Number(user.block_id))) {
      throw createHttpError(403, `Access denied: ${entityLabel} is outside your assigned block`);
    }
    if (user.cell_id && (record.cell_id == null || Number(record.cell_id) !== Number(user.cell_id))) {
      throw createHttpError(403, `Access denied: ${entityLabel} is outside your assigned cell`);
    }
  }
}

/**
 * Validates Zone -> Block -> Cell -> Village referential hierarchy and enforces
 * geographic write scope for non-Level-1 users.
 */
export async function validateHierarchyAndScope(
  dbClient,
  user,
  { zone_id = null, block_id = null, cell_id = null, village_id = null } = {},
) {
  const execQuery = dbClient && typeof dbClient.query === 'function'
    ? dbClient.query.bind(dbClient)
    : defaultQuery;

  const zoneId = zone_id !== null && zone_id !== undefined && zone_id !== '' ? Number(zone_id) : null;
  const blockId = block_id !== null && block_id !== undefined && block_id !== '' ? Number(block_id) : null;
  const cellId = cell_id !== null && cell_id !== undefined && cell_id !== '' ? Number(cell_id) : null;
  const villageId = village_id !== null && village_id !== undefined && village_id !== '' ? Number(village_id) : null;

  if (zoneId !== null) {
    const zoneRes = await execQuery('SELECT id, name FROM zones WHERE id = $1', [zoneId]);
    if (zoneRes.rowCount === 0) {
      throw createHttpError(400, 'Selected zone does not exist');
    }
  }

  if (blockId !== null) {
    if (zoneId === null) {
      throw createHttpError(400, 'zone_id is required when block_id is provided');
    }
    const blockRes = await execQuery('SELECT id, zone_id, name FROM blocks WHERE id = $1', [blockId]);
    if (blockRes.rowCount === 0) {
      throw createHttpError(400, 'Selected block does not exist');
    }
    if (Number(blockRes.rows[0].zone_id) !== zoneId) {
      throw createHttpError(400, 'Selected block does not belong to the specified zone');
    }
  }

  if (cellId !== null) {
    if (blockId === null) {
      throw createHttpError(400, 'block_id is required when cell_id is provided');
    }
    const cellRes = await execQuery('SELECT id, block_id, name FROM cells WHERE id = $1', [cellId]);
    if (cellRes.rowCount === 0) {
      throw createHttpError(400, 'Selected cell does not exist');
    }
    if (Number(cellRes.rows[0].block_id) !== blockId) {
      throw createHttpError(400, 'Selected cell does not belong to the specified block');
    }
  }

  if (villageId !== null) {
    if (cellId === null) {
      throw createHttpError(400, 'cell_id is required when village_id is provided');
    }
    const villageRes = await execQuery('SELECT id, cell_id, name FROM villages WHERE id = $1', [villageId]);
    if (villageRes.rowCount === 0) {
      throw createHttpError(400, 'Selected village does not exist');
    }
    if (Number(villageRes.rows[0].cell_id) !== cellId) {
      throw createHttpError(400, 'Selected village does not belong to the specified cell');
    }
  }

  const level = user ? getRoleLevel(user.role) : null;
  if (user && level !== 1) {
    if (!level || !user.zone_id) {
      throw createHttpError(403, 'Your account is not assigned to an operational zone');
    }
    if (zoneId !== null && zoneId !== Number(user.zone_id)) {
      throw createHttpError(403, 'Access denied: cannot write outside your assigned zone');
    }
    if (level === 3) {
      if (!user.block_id || blockId === null || blockId !== Number(user.block_id)) {
        throw createHttpError(403, 'Access denied: cannot write outside your assigned block');
      }
    }
    if (level === 4) {
      if (!user.block_id && !user.cell_id) {
        throw createHttpError(403, 'Your account is not assigned to an operational cell');
      }
      if (user.block_id && (blockId === null || blockId !== Number(user.block_id))) {
        throw createHttpError(403, 'Access denied: cannot write outside your assigned block');
      }
      if (user.cell_id && (cellId === null || cellId !== Number(user.cell_id))) {
        throw createHttpError(403, 'Access denied: cannot write outside your assigned cell');
      }
    }
  }

  return {
    zone_id: zoneId,
    block_id: blockId,
    cell_id: cellId,
    village_id: villageId,
  };
}
