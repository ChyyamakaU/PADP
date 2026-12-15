import fs from 'node:fs';
import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

function resolveCaCert(value) {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes('BEGIN CERTIFICATE')) return trimmed;
  try {
    if (fs.existsSync(trimmed)) return fs.readFileSync(trimmed, 'utf8');
  } catch {
    // fall through to treat as raw/invalid path
  }
  return trimmed;
}

function buildDbConnection() {
  const rawUrl = env.DATABASE_URL;
  let connectionString = rawUrl;
  let sslmode;
  try {
    const u = new URL(rawUrl);
    sslmode = (u.searchParams.get('sslmode') || '').toLowerCase();
    // pg uses URL sslmode unless ssl option is explicitly an object; remove it so our
    // environment-aware ssl config is authoritative.
    if (u.searchParams.has('sslmode')) {
      u.searchParams.delete('sslmode');
      connectionString = u.toString();
    }
  } catch {
    // keep raw URL if parsing fails
  }

  const ca = resolveCaCert(env.DB_CA_CERT);
  const sslRequired = env.useSsl || (sslmode && sslmode !== 'disable');
  if (!sslRequired) return { connectionString, ssl: false };

  if (ca) {
    return { connectionString, ssl: { ca, rejectUnauthorized: true } };
  }

  // Relaxed verification only for local development, or explicit no-verify.
  // For production use DB_CA_CERT (recommended) for proper verification.
  const relaxed = env.NODE_ENV === 'development' || sslmode === 'no-verify';
  return { connectionString, ssl: { rejectUnauthorized: !relaxed } };
}

const dbConnection = buildDbConnection();

export const pool = new Pool({
  ...dbConnection,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

export async function query(text, params) {
  return pool.query(text, params);
}

export async function withTransaction(callback) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export default {
  pool,
  query,
  withTransaction,
};
