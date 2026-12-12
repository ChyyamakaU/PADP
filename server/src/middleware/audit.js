import { query as defaultQuery } from '../config/db.js';

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  const raw = req.ip || req.socket?.remoteAddress || '';
  return String(raw).slice(0, 64) || null;
}

export async function logAudit(
  {
    actorId = null,
    actorRole = null,
    action,
    entityType,
    entityId = null,
    zoneId = null,
    metadata = {},
    ipAddress = null,
  },
  dbClient = null,
) {
  const execQuery = dbClient && typeof dbClient.query === 'function'
    ? dbClient.query.bind(dbClient)
    : defaultQuery;

  await execQuery(
    `INSERT INTO audit_logs (
       actor_id, actor_role, action, entity_type, entity_id, zone_id, metadata, ip_address
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)`,
    [
      actorId,
      actorRole,
      action,
      entityType,
      entityId !== null && entityId !== undefined ? String(entityId) : null,
      zoneId !== null && zoneId !== undefined ? Number(zoneId) : null,
      JSON.stringify(metadata ?? {}),
      ipAddress,
    ],
  );
}
