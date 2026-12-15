import crypto from 'node:crypto';

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomToken(length) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHANUMERIC[bytes[i] % ALPHANUMERIC.length];
  }
  return out;
}

export function generateFarmerCode() {
  return `PADP-PL-${randomToken(6)}`;
}

export function generateQueryRef() {
  return `QRY-${randomToken(6)}`;
}

export function generateProgrammeCode() {
  const year = new Date().getUTCFullYear();
  return `PRG-${year}-${randomToken(4)}`;
}

export function generateCaseRef(prefix = 'AIC') {
  const safe = String(prefix || 'AIC').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4) || 'AIC';
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `${safe}-${ymd}-${randomToken(5)}`;
}


/**
 * Normalizes Nigerian phone numbers (e.g., 080..., 234..., +234...) to +234...
 */
export function normalizeNigerianPhone(raw) {
  if (raw === null || raw === undefined) {
    return '';
  }

  const trimmed = String(raw).trim();
  if (!trimmed) {
    return '';
  }

  const compact = trimmed.replace(/[\s\-().]/g, '');

  if (compact.startsWith('+2340') && compact.length === 15) {
    return `+234${compact.slice(5)}`;
  }
  if (compact.startsWith('+234')) {
    return compact;
  }
  if (compact.startsWith('00234')) {
    const rest = compact.slice(5);
    return rest.startsWith('0') && rest.length === 11
      ? `+234${rest.slice(1)}`
      : `+234${rest}`;
  }
  if (compact.startsWith('234') && compact.length >= 13) {
    const rest = compact.slice(3);
    return rest.startsWith('0') && rest.length === 11
      ? `+234${rest.slice(1)}`
      : `+234${rest}`;
  }
  if (compact.startsWith('0') && compact.length === 11) {
    return `+234${compact.slice(1)}`;
  }
  if (/^[789]\d{9}$/.test(compact)) {
    return `+234${compact}`;
  }

  return compact;
}
