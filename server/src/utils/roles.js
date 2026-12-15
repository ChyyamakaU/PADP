export const ROLE_LEVELS = {
  PM: 1,
  HQ_ADMIN: 1,
  PROGRAMME_MANAGER: 1,
  ZONAL_SUPERVISOR: 2,
  ZONAL_MANAGER: 2,
  BLOCK_SUPERVISOR: 3,
  FIELD_OFFICER: 4,
  VEA: 4,
};

export const ALL_ROLES = Object.keys(ROLE_LEVELS);
export const LEVEL_1_ROLES = ['PM', 'HQ_ADMIN', 'PROGRAMME_MANAGER'];
export const LEVEL_2_ROLES = ['ZONAL_SUPERVISOR', 'ZONAL_MANAGER'];
export const LEVEL_3_ROLES = ['BLOCK_SUPERVISOR'];
export const LEVEL_4_ROLES = ['FIELD_OFFICER', 'VEA'];

export const ROLE_CHECK_SQL =
  "role IN ('PM', 'HQ_ADMIN', 'PROGRAMME_MANAGER', 'ZONAL_SUPERVISOR', 'ZONAL_MANAGER', 'BLOCK_SUPERVISOR', 'FIELD_OFFICER', 'VEA')";

/**
 * Resolves a PADP role string to its 4-tier hierarchy level (1..4).
 */
export function getRoleLevel(role) {
  const key = String(role || '').trim().toUpperCase();
  return ROLE_LEVELS[key] || null;
}

/**
 * Checks whether a user (or role) belongs to any of the given hierarchy levels.
 */
export function isLevel(userOrRole, ...levels) {
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole?.role;
  const lvl = getRoleLevel(role);
  return lvl !== null && levels.includes(lvl);
}
