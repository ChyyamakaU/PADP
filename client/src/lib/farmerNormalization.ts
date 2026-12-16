export const ALREADY_REGISTERED_CODE = 'ALREADY_REGISTERED';
export const ALREADY_REGISTERED_MESSAGE =
  'A farmer with this name and phone number is already registered.';

/**
 * Normalizes a Nigerian phone number to the standard 11-digit local format
 * (0XXXXXXXXXX) for reliable duplicate matching.
 */
export function normalizePhoneNumber(raw: unknown): string {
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
export function normalizeFullName(raw: unknown): string {
  if (raw === null || raw === undefined) {
    return '';
  }
  return String(raw).trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isAlreadyRegisteredError(err: any): boolean {
  const data = err?.data;
  return Boolean(
    err?.code === ALREADY_REGISTERED_CODE ||
      data?.code === ALREADY_REGISTERED_CODE ||
      (err?.status === 409 &&
        typeof data?.message === 'string' &&
        /already registered/i.test(data.message) &&
        data?.code === ALREADY_REGISTERED_CODE),
  );
}

export function formatAlreadyRegisteredNotice(err: any): string {
  const data = err?.data || {};
  const referenceId = data.existingRegistrationId || err?.existingRegistrationId || '';
  const base =
    'Already Registered: A farmer with this name and phone number is already in the PADP database.';
  return referenceId
    ? `${base} Existing Reference ID: ${referenceId}.`
    : base;
}
