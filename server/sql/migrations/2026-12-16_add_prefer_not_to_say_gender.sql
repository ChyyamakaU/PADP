DO $$
DECLARE
  constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'farmers'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%gender%'
  LOOP
    EXECUTE format('ALTER TABLE farmers DROP CONSTRAINT %I', constraint_name);
  END LOOP;
END $$;

ALTER TABLE farmers
  ADD CONSTRAINT farmers_gender_check
  CHECK (gender IN ('Male', 'Female', 'Not Specified', 'Prefer not to say'));
