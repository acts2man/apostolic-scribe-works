-- Skool members' discount (2027-01-02): who may claim it, one discount per person, and who may call what.
-- One DO block that always ends in an exception, so nothing persists. Run with db-tests.mjs.
DO $t$
DECLARE
  u uuid := gen_random_uuid(); u2 uuid := gen_random_uuid(); u3 uuid := gen_random_uuid(); boss uuid;
  c text; c2 text; r jsonb; out jsonb := '[]'::jsonb; refused boolean; m uuid;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  SELECT x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rollback-test-'||x||'@example.invalid', '', now(), now(), now(), '{}', '{}'
    FROM unnest(ARRAY[u, u2, u3]) x;
  SELECT user_id INTO boss FROM user_roles WHERE role='owner' LIMIT 1;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', boss, 'role', 'authenticated')::text, true);
  c := admin_skool_link('new');

  r := skool_claim('nope', u, 'a@example.invalid', 'Ann', 'ann@example.invalid');
  out := out || jsonb_build_object('t','a wrong link is refused', 'pass', r->>'reason'='bad_link', 'got', r);
  r := skool_claim(c, NULL, 'New@example.invalid', 'Ann', 'Ann@example.invalid');
  m := (r->>'id')::uuid;
  out := out || jsonb_build_object('t','someone with no account can claim', 'pass', (r->>'ok')::boolean AND m IS NOT NULL, 'got', r);
  r := skool_claim(c, NULL, 'new@example.invalid', 'Ann L', 'ann@example.invalid');
  out := out || jsonb_build_object('t','trying again keeps one row', 'pass', (r->>'id')::uuid = m, 'got', r);
  r := admin_skool_overview();
  out := out || jsonb_build_object('t','an unfinished checkout is not listed', 'pass', NOT r->'members' @> jsonb_build_array(jsonb_build_object('id', m)), 'got', r);

  UPDATE skool_members SET status='active', user_id=u, started_at=now() WHERE id=m;
  r := admin_skool_overview();
  out := out || jsonb_build_object('t','a member with the discount is listed', 'pass', r->'members' @> jsonb_build_array(jsonb_build_object('id', m, 'status', 'active')), 'got', r);
  r := skool_claim(c, u2, 'two@example.invalid', 'Not Ann', 'ANN@example.invalid');
  out := out || jsonb_build_object('t','the same Skool email can''t be used on a second account', 'pass', r->>'reason'='skool_used', 'got', r);
  r := skool_claim(c, u, 'changed@example.invalid', 'Ann', 'ann@example.invalid');
  out := out || jsonb_build_object('t','a member coming back keeps their row', 'pass', (r->>'id')::uuid = m, 'got', r);
  UPDATE skool_members SET status='ended' WHERE id=m;
  r := skool_claim(c, u, 'changed@example.invalid', 'Ann', 'ann@example.invalid');
  out := out || jsonb_build_object('t','an ended member can''t take it back alone', 'pass', r->>'reason'='ended', 'got', r);

  INSERT INTO founder_invites (plan, victory, redeemed_by, redeemed_at, free_until, video_received_at) VALUES ('believer', true, u2, now(), now() - interval '1 day', now());
  r := skool_claim(c, u2, 'two@example.invalid', 'Two', 'two@example.invalid');
  out := out || jsonb_build_object('t','a founding tester keeps the better price', 'pass', r->>'reason'='founder', 'got', r);
  INSERT INTO byo_plans (user_id, eligible, active) VALUES (u3, true, true);
  r := skool_claim(c, u3, 'three@example.invalid', 'Three', 'three@example.invalid');
  out := out || jsonb_build_object('t','an own-key plan is refused', 'pass', r->>'reason'='own_key', 'got', r);
  r := skool_claim(c, boss, 'boss@example.invalid', 'Boss', 'boss@example.invalid');
  out := out || jsonb_build_object('t','an unbilled account is refused', 'pass', r->>'reason'='not_billed', 'got', r);

  c2 := admin_skool_link('new');
  r := skool_claim(c, NULL, 'late@example.invalid', 'Late', 'late@example.invalid');
  out := out || jsonb_build_object('t','replacing the link stops the old one', 'pass', c2 <> c AND r->>'reason'='bad_link', 'got', r);
  PERFORM admin_skool_link('close');
  out := out || jsonb_build_object('t','closing leaves no live link', 'pass', admin_skool_overview()->>'code' IS NULL, 'got', null);

  PERFORM set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  BEGIN PERFORM admin_skool_overview(); refused := false; EXCEPTION WHEN insufficient_privilege THEN refused := true; END;
  out := out || jsonb_build_object('t','a member cannot see the list', 'pass', refused, 'got', refused);
  BEGIN PERFORM admin_skool_link('new'); refused := false; EXCEPTION WHEN insufficient_privilege THEN refused := true; END;
  out := out || jsonb_build_object('t','a member cannot change the link', 'pass', refused, 'got', refused);
  out := out || jsonb_build_object('t','browsers cannot claim or read the tables directly', 'pass',
    NOT has_function_privilege('authenticated', 'public.skool_claim(text,uuid,text,text,text)', 'execute')
    AND NOT has_function_privilege('anon', 'public.skool_claim(text,uuid,text,text,text)', 'execute')
    AND NOT has_function_privilege('anon', 'public.admin_skool_overview()', 'execute')
    AND NOT has_table_privilege('authenticated', 'public.skool_members', 'select')
    AND NOT has_table_privilege('anon', 'public.skool_links', 'select'), 'got', null);

  RAISE EXCEPTION 'RESULTS:%', out::text;
END $t$;
