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

export function getRoleLevel(userOrRole) {
  if (!userOrRole) return null;
  if (typeof userOrRole === 'object') {
    const directLevel = Number(userOrRole.level);
    if ([1, 2, 3, 4].includes(directLevel)) {
      return directLevel;
    }
    const roleKey = String(userOrRole.role || '').trim().toUpperCase();
    return ROLE_LEVELS[roleKey] || null;
  }
  const roleKey = String(userOrRole).trim().toUpperCase();
  return ROLE_LEVELS[roleKey] || null;
}

export function isLevel(userOrRole, ...levels) {
  const lvl = getRoleLevel(userOrRole);
  return lvl !== null && levels.includes(lvl);
}

export function cleanZoneName(name, fallback = '') {
  if (!name) return fallback;
  return String(name).replace(/\s*\(Demo\)\s*/gi, '').trim();
}

export function formatRoleProfileTitle(user) {
  if (!user) return '';
  if (user.job_title) return user.job_title;
  const level = getRoleLevel(user);
  if (level === 1) return 'Programme Manager (HQ)';
  if (level === 2) {
    const zone = cleanZoneName(user.zone_name, 'Assigned Zone');
    return `Zonal Manager (${zone})`;
  }
  if (level === 3) {
    return `Block Supervisor (${user.block_name || 'Assigned Block'})`;
  }
  return `Field Officer / VEA (${user.cell_name ? `${user.cell_name} Cell` : 'Assigned Cell'})`;
}

export function formatTerritoryBadge(user) {
  if (!user) return '';
  const level = getRoleLevel(user);
  if (level === 1) return 'All Plateau State Zones';
  if (level === 2) return cleanZoneName(user.zone_name) || 'Assigned Zone';
  if (level === 3) {
    return user.block_name ? `${user.block_name} Block (LGA)` : cleanZoneName(user.zone_name) || 'Assigned Block';
  }
  if (level === 4) {
    if (user.cell_name) return `${user.cell_name} Cell`;
    if (user.block_name) return `${user.block_name} Block (LGA)`;
    return cleanZoneName(user.zone_name) || 'Assigned Cell';
  }
  return cleanZoneName(user.zone_name) || 'Assigned Scope';
}
