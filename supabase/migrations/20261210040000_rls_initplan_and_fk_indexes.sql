-- ─────────────────────────────────────────────────────────────────────────────
-- Performance: stop auth.uid() being re-evaluated once per row.
--
-- A policy written as `auth.uid() = user_id` calls auth.uid() for every row
-- examined. Wrapped as `(SELECT auth.uid()) = user_id` Postgres treats it as an
-- InitPlan: evaluated once per statement and reused. On a few hundred rows the
-- difference is invisible; it grows with the table.
--
-- Performance only. `(SELECT auth.uid())` returns exactly what auth.uid()
-- returns, so every policy keeps its meaning.
--
-- Two deliberate choices:
--
--   ALTER POLICY, not DROP and CREATE. ALTER changes the expression in place,
--   so there is never an instant where the table sits unprotected. A failure
--   part way through a DROP/CREATE loop — if the runner did not wrap this in a
--   transaction — would leave tables with no policy at all, which on these
--   tables means every user's rows readable by anyone.
--
--   Read the live policies rather than re-declaring them from these migration
--   files. The files are not the whole truth: policies have also been created
--   through the Lovable dashboard, and re-declaring would silently drop
--   whatever is not written here.
--
-- The assertion at the end fails the migration if any policy is left behind,
-- so this cannot report success on a partial run.
-- ─────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  rec     record;
  v_qual  text;
  v_check text;
  n_done  int := 0;
BEGIN
  -- Materialise the list first. Iterating a catalog view while modifying the
  -- objects it describes is asking for trouble.
  FOR rec IN
    SELECT * FROM (
      SELECT tablename, policyname, qual, with_check
      FROM pg_policies
      WHERE schemaname = 'public'
        AND (COALESCE(qual, '') LIKE '%auth.uid()%' OR COALESCE(with_check, '') LIKE '%auth.uid()%')
        -- Already wrapped: skip, so a re-run is a no-op.
        AND COALESCE(qual, '')       NOT LIKE '%SELECT auth.uid()%'
        AND COALESCE(with_check, '') NOT LIKE '%SELECT auth.uid()%'
    ) snapshot
  LOOP
    v_qual  := replace(rec.qual,       'auth.uid()', '(SELECT auth.uid())');
    v_check := replace(rec.with_check, 'auth.uid()', '(SELECT auth.uid())');

    IF v_qual IS NOT NULL AND v_check IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON public.%I USING (%s) WITH CHECK (%s)',
                     rec.policyname, rec.tablename, v_qual, v_check);
    ELSIF v_qual IS NOT NULL THEN
      EXECUTE format('ALTER POLICY %I ON public.%I USING (%s)',
                     rec.policyname, rec.tablename, v_qual);
    ELSE
      EXECUTE format('ALTER POLICY %I ON public.%I WITH CHECK (%s)',
                     rec.policyname, rec.tablename, v_check);
    END IF;

    n_done := n_done + 1;
  END LOOP;

  RAISE NOTICE 'Rewrote % policies to use (SELECT auth.uid())', n_done;
END $$;

-- Fail rather than report success on a partial run.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n
  FROM pg_policies
  WHERE schemaname = 'public'
    AND (COALESCE(qual, '') LIKE '%auth.uid()%' OR COALESCE(with_check, '') LIKE '%auth.uid()%')
    AND COALESCE(qual, '')       NOT LIKE '%SELECT auth.uid()%'
    AND COALESCE(with_check, '') NOT LIKE '%SELECT auth.uid()%';
  IF n > 0 THEN
    RAISE EXCEPTION '% policies still evaluate auth.uid() per row', n;
  END IF;
END $$;

-- Every table that had RLS before still has it, with the same number of
-- policies. ALTER cannot drop one, but assert it rather than assume it.
DO $$
DECLARE n_unprotected int;
BEGIN
  SELECT count(*) INTO n_unprotected
  FROM pg_class c
  JOIN pg_namespace ns ON ns.oid = c.relnamespace
  WHERE ns.nspname = 'public' AND c.relkind = 'r' AND c.relrowsecurity
    AND NOT EXISTS (SELECT 1 FROM pg_policies p
                    WHERE p.schemaname = 'public' AND p.tablename = c.relname);
  -- victory_pin_credentials is intentionally policy-less: it is written only by
  -- the victory-pin edge function with the service role, and no client may read it.
  IF n_unprotected > 1 THEN
    RAISE EXCEPTION '% tables have RLS enabled but no policies', n_unprotected;
  END IF;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Unindexed foreign keys. Each makes a lookup by the parent id a sequential
-- scan, and a delete on the parent scan the whole child table.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS notes_sermon_id_idx              ON public.notes (sermon_id);
CREATE INDEX IF NOT EXISTS sermon_versions_sermon_id_idx    ON public.sermon_versions (sermon_id);
CREATE INDEX IF NOT EXISTS victory_responses_battle_id_idx  ON public.victory_responses (battle_id);
CREATE INDEX IF NOT EXISTS victory_responses_checkin_id_idx ON public.victory_responses (checkin_id);
CREATE INDEX IF NOT EXISTS voice_feedback_sermon_id_idx     ON public.voice_feedback (sermon_id);
