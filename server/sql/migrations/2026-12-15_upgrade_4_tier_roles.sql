-- Upgrade PADP staff roles from 3-tier to 4-tier hierarchy:
-- Level 1: PM / HQ_ADMIN / PROGRAMME_MANAGER (Statewide)
-- Level 2: ZONAL_SUPERVISOR / ZONAL_MANAGER (Zone-scoped)
-- Level 3: BLOCK_SUPERVISOR (Block / LGA-scoped)
-- Level 4: FIELD_OFFICER / VEA (Cell & Village-scoped)

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (
    role IN (
      'PM',
      'HQ_ADMIN',
      'PROGRAMME_MANAGER',
      'ZONAL_SUPERVISOR',
      'ZONAL_MANAGER',
      'BLOCK_SUPERVISOR',
      'FIELD_OFFICER',
      'VEA'
    )
  );
