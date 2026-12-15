import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { getRoleLevel } from '../utils/roles.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Authentication token is required' });
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired authentication token' });
    }

    if (!payload?.sub) {
      return res.status(401).json({ error: 'Invalid token payload' });
    }

    const result = await query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.phone,
         u.role,
         u.job_title,
         u.department_id,
         d.name AS department_name,
         u.zone_id,
         z.name AS zone_name,
         u.block_id,
         b.name AS block_name,
         u.cell_id,
         c.name AS cell_name,
         u.is_active,
         u.last_login_at,
         u.created_at
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN zones z ON z.id = u.zone_id
       LEFT JOIN blocks b ON b.id = u.block_id
       LEFT JOIN cells c ON c.id = u.cell_id
       WHERE u.id = $1
       LIMIT 1`,
      [payload.sub],
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'User account no longer exists' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated. Contact HQ administration.' });
    }

    user.level = getRoleLevel(user.role);
    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireRoles(...allowedRoles) {
  const allowedLevels = new Set(
    allowedRoles.map((r) => getRoleLevel(r)).filter((lvl) => lvl !== null),
  );
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const userLevel = getRoleLevel(req.user.role);
    if (!allowedRoles.includes(req.user.role) && !(userLevel && allowedLevels.has(userLevel))) {
      return res.status(403).json({
        error: 'Insufficient permissions for this action',
      });
    }
    return next();
  };
}

export function requireLevels(...allowedLevels) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const userLevel = getRoleLevel(req.user.role);
    if (!userLevel || !allowedLevels.includes(userLevel)) {
      return res.status(403).json({
        error: 'Insufficient permissions for this action',
      });
    }
    return next();
  };
}
