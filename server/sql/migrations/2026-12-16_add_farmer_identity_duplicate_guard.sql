-- Prevent duplicate farmer registrations for the same normalized phone number
-- and normalized full name. Additive and non-destructive.

CREATE OR REPLACE FUNCTION padp_normalize_phone(raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  WITH cleaned AS (
    SELECT regexp_replace(COALESCE(raw, ''), '[[:space:]().-]', '', 'g') AS compact
  ),
  stripped AS (
    SELECT
      compact,
      CASE
        WHEN compact LIKE '+234%' THEN substr(compact, 5)
        WHEN compact LIKE '00234%' THEN substr(compact, 6)
        WHEN compact LIKE '234%' THEN substr(compact, 4)
        ELSE compact
      END AS local
    FROM cleaned
  )
  SELECT CASE
    WHEN local ~ '^0[789][01][0-9]{8}$' THEN local
    WHEN local ~ '^[789][01][0-9]{8}$' THEN '0' || local
    WHEN compact ~ '^0[789][01][0-9]{8}$' THEN compact
    WHEN compact ~ '^[789][01][0-9]{8}$' THEN '0' || compact
    ELSE compact
  END
  FROM stripped;
$$;

CREATE OR REPLACE FUNCTION padp_normalize_name(raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(btrim(regexp_replace(COALESCE(raw, ''), '[[:space:]]+', ' ', 'g')));
$$;

-- Safely deduplicate any pre-existing duplicate farmer rows, keeping the
-- earliest record per normalized identity and preserving linked visits/queries.
DO $$
DECLARE
  dup RECORD;
  keeper_id UUID;
BEGIN
  FOR dup IN
    SELECT f.id,
           padp_normalize_phone(f.phone) AS normalized_phone,
           padp_normalize_name(f.full_name) AS normalized_name
    FROM farmers f
    WHERE EXISTS (
      SELECT 1
      FROM farmers earlier
      WHERE earlier.id <> f.id
        AND padp_normalize_phone(earlier.phone) = padp_normalize_phone(f.phone)
        AND padp_normalize_name(earlier.full_name) = padp_normalize_name(f.full_name)
        AND (earlier.created_at, earlier.id) < (f.created_at, f.id)
    )
  LOOP
    SELECT f.id INTO keeper_id
    FROM farmers f
    WHERE f.id <> dup.id
      AND padp_normalize_phone(f.phone) = dup.normalized_phone
      AND padp_normalize_name(f.full_name) = dup.normalized_name
    ORDER BY f.created_at ASC, f.id ASC
    LIMIT 1;

    IF keeper_id IS NOT NULL THEN
      UPDATE extension_visits SET farmer_id = keeper_id WHERE farmer_id = dup.id;
      UPDATE farmer_queries SET farmer_id = keeper_id WHERE farmer_id = dup.id;

      UPDATE programme_enrollments pe
      SET farmer_id = keeper_id
      WHERE pe.farmer_id = dup.id
        AND NOT EXISTS (
          SELECT 1 FROM programme_enrollments k
          WHERE k.farmer_id = keeper_id AND k.programme_id = pe.programme_id
        );

      DELETE FROM programme_enrollments WHERE farmer_id = dup.id;
      DELETE FROM farmers WHERE id = dup.id;
    END IF;
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS farmers_normalized_phone_name_key
  ON farmers (padp_normalize_phone(phone), padp_normalize_name(full_name));
