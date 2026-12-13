import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { getClientIp, logAudit } from '../middleware/audit.js';
import { validateBody } from '../middleware/validate.js';
import { normalizeNigerianPhone } from '../utils/codes.js';
import { createHttpError, validateHierarchyAndScope } from '../utils/scope.js';

const router = Router();

const uuidSchema = z.string().uuid();
const optionalId = z.union([z.coerce.number().int().positive(), z.null()]).optional();

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(8, 'New password must be at least 8 characters long'),
});

const createStaffSchema = z.object({
  full_name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).optional().nullable(),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  role: z.enum(['PM', 'ZONAL_SUPERVISOR', 'FIELD_OFFICER']),
  job_title: z.string().trim().max(150).optional().nullable(),
  department_id: optionalId,
  zone_id: optionalId,
  block_id: optionalId,
  cell_id: optionalId,
});

const updateStatusSchema = z.object({
  is_active: z.boolean(),
});

const USER_PUBLIC_SELECT = `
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
  u.created_at,
  u.updated_at
`;

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await query(
      `SELECT ${USER_PUBLIC_SELECT}, u.password_hash
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN zones z ON z.id = u.zone_id
       LEFT JOIN blocks b ON b.id = u.block_id
       LEFT JOIN cells c ON c.id = u.cell_id
       WHERE LOWER(u.email) = LOWER($1)
       LIMIT 1`,
      [email],
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const row = result.rows[0];
    if (!row.is_active) {
      return res.status(403).json({ error: 'Account is deactivated. Contact HQ administration.' });
    }

    const validPassword = await bcrypt.compare(password, row.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const loginUpdate = await query(
      `UPDATE users
       SET last_login_at = NOW(), updated_at = NOW()
       WHERE id = $1
       RETURNING last_login_at`,
      [row.id],
    );

    const { password_hash: _removed, ...safeUser } = row;
    safeUser.last_login_at = loginUpdate.rows[0]?.last_login_at ?? safeUser.last_login_at;

    const token = jwt.sign(
      {
        sub: safeUser.id,
        role: safeUser.role,
        zone_id: safeUser.zone_id,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN },
    );

    await logAudit({
      actorId: safeUser.id,
      actorRole: safeUser.role,
      action: 'USER_LOGIN',
      entityType: 'USER',
      entityId: safeUser.id,
      zoneId: safeUser.zone_id,
      metadata: { email: safeUser.email },
      ipAddress: getClientIp(req),
    });

    return res.json({ token, user: safeUser });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', authenticate, (req, res) => {
  return res.json({ user: req.user });
});

router.post(
  '/change-password',
  authenticate,
  validateBody(changePasswordSchema),
  async (req, res, next) => {
    try {
      const { current_password, new_password } = req.body;
      const userRes = await query(
        'SELECT password_hash FROM users WHERE id = $1 LIMIT 1',
        [req.user.id],
      );

      if (userRes.rowCount === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const matches = await bcrypt.compare(current_password, userRes.rows[0].password_hash);
      if (!matches) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }

      const newHash = await bcrypt.hash(new_password, 12);
      await query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [newHash, req.user.id],
      );

      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: 'PASSWORD_CHANGED',
        entityType: 'USER',
        entityId: req.user.id,
        zoneId: req.user.zone_id,
        metadata: {},
        ipAddress: getClientIp(req),
      });

      return res.json({ message: 'Password updated successfully' });
    } catch (error) {
      return next(error);
    }
  },
);

router.get(
  '/users',
  authenticate,
  requireRoles('PM', 'ZONAL_SUPERVISOR'),
  async (req, res, next) => {
    try {
      const params = [];
      const conditions = [];

      if (req.user.role === 'ZONAL_SUPERVISOR') {
        if (!req.user.zone_id) {
          return res.json({ users: [] });
        }
        params.push(req.user.zone_id);
        conditions.push(`u.zone_id = $${params.length}`);
        conditions.push(`u.role IN ('ZONAL_SUPERVISOR', 'FIELD_OFFICER')`);
      }

      const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const result = await query(
        `SELECT ${USER_PUBLIC_SELECT}
         FROM users u
         LEFT JOIN departments d ON d.id = u.department_id
         LEFT JOIN zones z ON z.id = u.zone_id
         LEFT JOIN blocks b ON b.id = u.block_id
         LEFT JOIN cells c ON c.id = u.cell_id
         ${whereClause}
         ORDER BY u.created_at DESC`,
        params,
      );

      return res.json({ users: result.rows });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  '/users',
  authenticate,
  requireRoles('PM'),
  validateBody(createStaffSchema),
  async (req, res, next) => {
    try {
      const {
        full_name,
        email,
        phone,
        password,
        role,
        job_title,
        department_id = null,
        zone_id = null,
        block_id = null,
        cell_id = null,
      } = req.body;

      if (role !== 'PM' && !zone_id) {
        return res.status(400).json({
          error: 'zone_id is required for ZONAL_SUPERVISOR and FIELD_OFFICER accounts',
        });
      }

      const createdUser = await withTransaction(async (client) => {
        if (department_id !== null && department_id !== undefined) {
          const deptRes = await client.query(
            'SELECT id FROM departments WHERE id = $1',
            [department_id],
          );
          if (deptRes.rowCount === 0) {
            throw createHttpError(400, 'Selected department does not exist');
          }
        }

        const geo = await validateHierarchyAndScope(client, req.user, {
          zone_id,
          block_id,
          cell_id,
        });

        const existingEmail = await client.query(
          'SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
          [email],
        );
        if (existingEmail.rowCount > 0) {
          throw createHttpError(409, 'A staff account with this email already exists');
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const normalizedPhone = phone ? normalizeNigerianPhone(phone) : null;

        const insertRes = await client.query(
          `INSERT INTO users (
             full_name, email, phone, password_hash, role, job_title,
             department_id, zone_id, block_id, cell_id, is_active
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
           RETURNING id`,
          [
            full_name,
            email.toLowerCase(),
            normalizedPhone,
            passwordHash,
            role,
            job_title ?? null,
            department_id ?? null,
            geo.zone_id,
            geo.block_id,
            geo.cell_id,
          ],
        );

        const newId = insertRes.rows[0].id;
        const fullRes = await client.query(
          `SELECT ${USER_PUBLIC_SELECT}
           FROM users u
           LEFT JOIN departments d ON d.id = u.department_id
           LEFT JOIN zones z ON z.id = u.zone_id
           LEFT JOIN blocks b ON b.id = u.block_id
           LEFT JOIN cells c ON c.id = u.cell_id
           WHERE u.id = $1`,
          [newId],
        );

        await logAudit(
          {
            actorId: req.user.id,
            actorRole: req.user.role,
            action: 'STAFF_CREATED',
            entityType: 'USER',
            entityId: newId,
            zoneId: geo.zone_id,
            metadata: { email: email.toLowerCase(), role, job_title: job_title ?? null },
            ipAddress: getClientIp(req),
          },
          client,
        );

        return fullRes.rows[0];
      });

      return res.status(201).json({ user: createdUser });
    } catch (error) {
      return next(error);
    }
  },
);

router.patch(
  '/users/:id/status',
  authenticate,
  requireRoles('PM'),
  validateBody(updateStatusSchema),
  async (req, res, next) => {
    try {
      const idCheck = uuidSchema.safeParse(req.params.id);
      if (!idCheck.success) {
        return res.status(400).json({ error: 'Invalid user ID format' });
      }
      const targetUserId = idCheck.data;
      const { is_active } = req.body;

      if (targetUserId === req.user.id && !is_active) {
        return res.status(400).json({ error: 'You cannot deactivate your own account' });
      }

      const updateRes = await query(
        `UPDATE users
         SET is_active = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING id, full_name, email, role, zone_id, is_active, updated_at`,
        [is_active, targetUserId],
      );

      if (updateRes.rowCount === 0) {
        return res.status(404).json({ error: 'Staff user not found' });
      }

      const updated = updateRes.rows[0];
      await logAudit({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: is_active ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED',
        entityType: 'USER',
        entityId: updated.id,
        zoneId: updated.zone_id,
        metadata: { email: updated.email, is_active },
        ipAddress: getClientIp(req),
      });

      return res.json({ user: updated });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
