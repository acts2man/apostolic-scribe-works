-- Founding tester invites (2026-12-27): single use, 30 free days with the plan's normal credits,
-- the half price opened by an admin, the return to Free, and who may call what.
-- One DO block that always ends in an exception, so nothing persists. Run with db-tests.mjs.
DO $t$
DECLARE
  u uuid := gen_random_uuid(); u2 uuid := gen_random_uuid(); boss uuid;
  i public.founder_invites; r jsonb; out jsonb := '[]'::jsonb; b public.credit_balances; s public.subscriptions; refused boolean;
BEGIN
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  SELECT x, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rollback-test-'||x||'@example.invalid', '', now(), now(), now(), '{}', '{}'
    FROM unnest(ARRAY[u, u2]) x;
  INSERT INTO public.founder_invites (plan, victory) VALUES ('minister', true) RETURNING * INTO i;

  r := redeem_founder_invite('0000000000000000', u);
  out := out || jsonb_build_object('t','an unknown code is refused', 'pass', r->>'reason'='bad_invite', 'got', r);
  r := redeem_founder_invite(i.code, u);
  SELECT * INTO b FROM credit_balances WHERE user_id=u; SELECT * INTO s FROM subscriptions WHERE user_id=u;
  out := out || jsonb_build_object('t','the link gives Minister + Victory, 4000 credits, 30 days', 'pass',
    (r->>'ok')::boolean AND s.plan='minister' AND s.victory_addon AND s.stripe_subscription_id IS NULL AND b.plan_credits=4000 AND NOT b.unlimited
    AND b.plan_period_end = now()+interval '30 days', 'got', to_jsonb(b));
  r := redeem_founder_invite(i.code, u2);
  out := out || jsonb_build_object('t','the same link does not work twice', 'pass', r->>'reason'='used', 'got', r);
  r := spend_credits(u, 'sermon', 80, null);
  out := out || jsonb_build_object('t','the Message Builder opens and is charged as usual', 'pass', (r->>'spent')::int=80, 'got', r);
  out := out || jsonb_build_object('t','no 7-day trial on top', 'pass', had_plan_trial(u), 'got', null);

  UPDATE subscriptions SET plan='believer' WHERE user_id=u2;
  INSERT INTO public.founder_invites (plan, victory) VALUES ('believer', false) RETURNING * INTO i;
  r := redeem_founder_invite(i.code, u2);
  out := out || jsonb_build_object('t','an account that already has a plan is refused', 'pass', r->>'reason'='has_plan', 'got', r);

  -- the member's own view, and the admin gate
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  r := my_founder();
  out := out || jsonb_build_object('t','the member sees their offer, half price not open yet', 'pass', (r->>'free')::boolean AND NOT (r->>'video')::boolean AND NOT (r->>'subscribed')::boolean, 'got', r);
  BEGIN PERFORM admin_founder_invites(); refused := false; EXCEPTION WHEN insufficient_privilege THEN refused := true; END;
  out := out || jsonb_build_object('t','a member cannot list invites', 'pass', refused, 'got', refused);
  BEGIN PERFORM admin_founder_action((SELECT id FROM founder_invites WHERE redeemed_by=u), 'video_received'); refused := false; EXCEPTION WHEN insufficient_privilege THEN refused := true; END;
  out := out || jsonb_build_object('t','a member cannot open their own half price', 'pass', refused, 'got', refused);
  out := out || jsonb_build_object('t','browsers cannot redeem, end or read the table directly', 'pass',
    NOT has_function_privilege('authenticated', 'public.redeem_founder_invite(text,uuid)', 'execute')
    AND NOT has_function_privilege('anon', 'public.redeem_founder_invite(text,uuid)', 'execute')
    AND NOT has_function_privilege('authenticated', 'public.end_founder_access()', 'execute')
    AND NOT has_function_privilege('anon', 'public.admin_founder_invites()', 'execute')
    AND NOT has_table_privilege('authenticated', 'public.founder_invites', 'select')
    AND NOT has_table_privilege('anon', 'public.founder_invites', 'select'), 'got', null);

  SELECT user_id INTO boss FROM user_roles WHERE role='owner' LIMIT 1;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', boss, 'role', 'authenticated')::text, true);
  PERFORM admin_founder_action((SELECT id FROM founder_invites WHERE redeemed_by=u), 'video_received');
  SELECT x INTO r FROM jsonb_array_elements(admin_founder_invites()) x WHERE x->>'user_id'=u::text;
  out := out || jsonb_build_object('t','the owner lists it as in the free month, video received', 'pass', r->>'status'='free' AND r->>'video_received_at' IS NOT NULL, 'got', r);

  -- day 30, not subscribed: back to Free
  UPDATE founder_invites SET free_until = now() - interval '1 minute' WHERE redeemed_by=u;
  PERFORM end_founder_access();
  SELECT * INTO b FROM credit_balances WHERE user_id=u; SELECT * INTO s FROM subscriptions WHERE user_id=u;
  out := out || jsonb_build_object('t','when the 30 days end the account returns to Free', 'pass', s.plan='free' AND NOT s.victory_addon AND b.plan_credits=0, 'got', to_jsonb(s));

  -- day 30, subscribed: nothing is taken away
  UPDATE subscriptions SET plan='minister', victory_addon=true, stripe_subscription_id='sub_rollback_test' WHERE user_id=u;
  UPDATE credit_balances SET plan_credits=4000 WHERE user_id=u;
  UPDATE founder_invites SET ended_at=NULL WHERE redeemed_by=u;
  PERFORM end_founder_access();
  SELECT * INTO b FROM credit_balances WHERE user_id=u; SELECT * INTO s FROM subscriptions WHERE user_id=u;
  out := out || jsonb_build_object('t','a tester who subscribed keeps the plan and credits', 'pass', s.plan='minister' AND s.victory_addon AND b.plan_credits=4000, 'got', to_jsonb(s));

  RAISE EXCEPTION 'RESULTS:%', out::text;
END $t$;
