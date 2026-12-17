-- Privacy test: a brand-new member and a visitor must see and change no member rows in any
-- table that has a user_id. Runs inside one DO block that always ends in an exception, so
-- the test member and everything it touched are rolled back. Run with scripts/smoke/db-tests.mjs.
DO $t$
DECLARE
  u uuid := gen_random_uuid(); t text; n bigint; out jsonb := '[]'::jsonb; leaks jsonb := '{}'::jsonb; anon_leaks jsonb := '{}'::jsonb; w bigint;
  tables text[];
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  VALUES (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rollback-rls-'||u||'@example.invalid', '', now(), now(), now(), '{}', '{}');
  SELECT array_agg(c.table_name::text) INTO tables FROM information_schema.columns c JOIN information_schema.tables tb USING (table_schema, table_name)
   WHERE c.table_schema='public' AND c.column_name='user_id' AND tb.table_type='BASE TABLE';

  -- As a brand-new signed-in member: may see no row that belongs to anyone else.
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  FOREACH t IN ARRAY tables LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I WHERE user_id IS NOT NULL AND user_id <> $1', t) INTO n USING u;
      IF n > 0 THEN leaks := leaks || jsonb_build_object(t, n); END IF;
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  END LOOP;
  -- and may change none of them
  FOREACH t IN ARRAY tables LOOP
    BEGIN
      EXECUTE format('WITH x AS (UPDATE public.%I SET user_id = user_id WHERE user_id IS NOT NULL AND user_id <> $1 RETURNING 1) SELECT count(*) FROM x', t) INTO w USING u;
      IF w > 0 THEN leaks := leaks || jsonb_build_object(t||' (UPDATE)', w); END IF;
      EXECUTE format('WITH x AS (DELETE FROM public.%I WHERE user_id IS NOT NULL AND user_id <> $1 RETURNING 1) SELECT count(*) FROM x', t) INTO w USING u;
      IF w > 0 THEN leaks := leaks || jsonb_build_object(t||' (DELETE)', w); END IF;
    EXCEPTION WHEN insufficient_privilege OR check_violation OR raise_exception OR foreign_key_violation THEN NULL; END;
  END LOOP;
  RESET ROLE;
  out := out || jsonb_build_object('t','member sees/changes no other member''s rows ('||array_length(tables,1)||' tables)', 'pass', leaks='{}'::jsonb, 'got', leaks);

  -- As a visitor with the public key.
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  SET LOCAL ROLE anon;
  FOREACH t IN ARRAY tables LOOP
    BEGIN
      EXECUTE format('SELECT count(*) FROM public.%I', t) INTO n;
      IF n > 0 THEN anon_leaks := anon_leaks || jsonb_build_object(t, n); END IF;
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  END LOOP;
  RESET ROLE;
  out := out || jsonb_build_object('t','visitor (anon key) reads no member rows', 'pass', anon_leaks='{}'::jsonb, 'got', anon_leaks);

  RAISE EXCEPTION 'RESULTS:%', out;
END $t$;
