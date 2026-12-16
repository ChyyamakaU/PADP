export const ALREADY_REGISTERED_CODE = 'ALREADY_REGISTERED';
export const ALREADY_REGISTERED_MESSAGE =
  'A farmer with this name and phone number is already registered.';

/**
 * Normalizes a Nigerian phone number to the standard 11-digit local format
 * (0XXXXXXXXXX) for reliable duplicate matching.
 */
export function normalizePhoneNumber(raw) {
  if (raw === null || raw === undefined) {
    return '';
  }

  const compact = String(raw).trim().replace(/[\s\-().]/g, '');
  if (!compact) {
    return '';
  }

  let local = compact;
  if (local.startsWith('+234')) {
    local = local.slice(4);
  } else if (local.startsWith('00234')) {
    local = local.slice(5);
  } else if (local.startsWith('234')) {
    local = local.slice(3);
  }

  if (/^0[789][01]\d{8}$/.test(local)) return local;
  if (/^[789][01]\d{8}$/.test(local)) return `0${local}`;
  if (/^0[789][01]\d{8}$/.test(compact)) return compact;
  if (/^[789][01]\d{8}$/.test(compact)) return `0${compact}`;
  return compact;
}

/**
 * Normalizes a farmer full name: trim, collapse repeated whitespace, lowercase.
 */
export function normalizeFullName(raw) {
  if (raw === null || raw === undefined) {
    return '';
  }
  return String(raw).trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Finds an existing farmer matching both the normalized phone number and
 * normalized full name. Accepts either a pg Pool or a transaction client.
 */
export async function findDuplicateFarmer(
  dbClient,
  { normalizedPhone, normalizedName },
) {
  if (!normalizedPhone || !normalizedName) return null;
  const result = await dbClient.query(
    `SELECT id, farmer_code
     FROM farmers
     WHERE padp_normalize_phone(phone) = $1
       AND padp_normalize_name(full_name) = $2
     LIMIT 1`,
    [normalizedPhone, normalizedName],
  );
  return result.rows[0] || null;
}

export function createAlreadyRegisteredError(existing) {
  const err = new Error(ALREADY_REGISTERED_MESSAGE);
  err.status = 409;
  err.code = ALREADY_REGISTERED_CODE;
  // Reference code is user-facing; fall back to the internal id if unavailable.
  err.existingRegistrationId = existing?.farmer_code || existing?.id || null;
  return err;
}
