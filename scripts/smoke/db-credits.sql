-- Credits test: plan gating, 402 out of credits, spend, refund, rate limit (429), webhook
-- replay (same invoice/pack/trial granted twice), ledger = balance, expiry, delete_user_data.
-- One DO block that always ends in an exception, so nothing persists. Run with db-tests.mjs.
DO $t$
DECLARE
  u uuid := gen_random_uuid();
  r jsonb; out jsonb := '[]'::jsonb; b public.credit_balances; i int; led bigint; n int; s int;
  PROCEDURE_OK boolean;
BEGIN
  -- A user that exists only inside this transaction.
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  VALUES (u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rollback-test-'||u||'@example.invalid', '', now(), now(), now(), '{}', '{}');
  out := out || jsonb_build_object('t','signup creates profile+subscription+balance', 'pass',
     (select count(*) from profiles where user_id=u)=1 and (select count(*) from subscriptions where user_id=u)=1);

  r := spend_credits(u, 'study', 1, null);
  out := out || jsonb_build_object('t','free plan cannot use Study Engine (locked)', 'pass', r->>'reason'='locked', 'got', r);

  UPDATE subscriptions SET plan='believer' WHERE user_id=u;
  r := spend_credits(u, 'study', 1, null);
  out := out || jsonb_build_object('t','believer with 0 credits -> no_credits (402)', 'pass', r->>'reason'='no_credits', 'got', r);

  PERFORM grant_plan_credits(u, 150, now()+interval '30 days', 'renew', 'in_test_1');
  PERFORM grant_plan_credits(u, 150, now()+interval '30 days', 'renew', 'in_test_1');
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','same invoice granted twice -> 150 once (webhook replay)', 'pass', b.plan_credits=150, 'got', b.plan_credits);

  r := spend_credits(u, 'sermon', 8, null);
  out := out || jsonb_build_object('t','believer cannot use Message Builder', 'pass', r->>'reason'='locked', 'got', r->>'reason');

  r := spend_credits(u, 'study', 1, 'req1'); led := (r->>'ledger_id')::bigint;
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','study spends 6 credits', 'pass', (r->>'spent')::int=6 and b.plan_credits=144, 'got', jsonb_build_object('spent',r->'spent','left',b.plan_credits));

  PERFORM refund_credits(led); PERFORM refund_credits(led);
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','refund restores once, double refund ignored', 'pass', b.plan_credits=150, 'got', b.plan_credits);

  -- rate limit: 20 per minute
  n := 0;
  FOR i IN 1..25 LOOP
    r := spend_credits(u, 'study_chat', 1, null);
    IF r->>'reason' = 'rate_limited' THEN n := n + 1; END IF;
  END LOOP;
  out := out || jsonb_build_object('t','rate limit 20/min: 1 study + 25 chats -> 6 refused (429)', 'pass', n=6, 'got', n);

  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  SELECT coalesce(sum(delta),0) INTO s FROM credit_ledger WHERE user_id=u;
  out := out || jsonb_build_object('t','ledger sum equals balance', 'pass', s = b.plan_credits + b.pack_credits + b.trial_credits, 'got', jsonb_build_object('ledger',s,'balance',b.plan_credits + b.pack_credits + b.trial_credits));

  PERFORM grant_pack_credits(u, 50, 'cs_test_pack'); PERFORM grant_pack_credits(u, 50, 'cs_test_pack');
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','pack grant replayed -> 50 once', 'pass', b.pack_credits=50, 'got', b.pack_credits);

  r := spend_credits(u, 'victory_chat', 1, null);
  out := out || jsonb_build_object('t','Victory without add-on is locked', 'pass', r->>'reason'='locked', 'got', coalesce(r->>'reason', r::text));

  -- plan period over: plan credits are not usable, pack still is
  UPDATE credit_balances SET plan_period_end = now() - interval '1 minute', rl_minute_n = 0 WHERE user_id=u;
  r := spend_credits(u, 'study', 1, null);
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','expired plan period: spend comes from the pack only', 'pass', (r->>'ok')::boolean and b.pack_credits=44, 'got', jsonb_build_object('r',r,'pack',b.pack_credits));

  -- minister + trial: trial bucket is spent first
  UPDATE subscriptions SET plan='minister' WHERE user_id=u;
  PERFORM grant_trial_credits(u, now()+interval '7 days', 'trial_test');
  PERFORM grant_trial_credits(u, now()+interval '7 days', 'trial_test');
  r := spend_credits(u, 'sermon', 8, null);
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','minister trial: sermon (Full, 8) taken from 75 trial credits, trial replay ignored', 'pass', (r->>'ok')::boolean and b.trial_credits=67 and b.pack_credits=44, 'got', jsonb_build_object('r',r,'trial',b.trial_credits,'pack',b.pack_credits));

  -- delete-account path
  r := delete_user_data(u);
  out := out || jsonb_build_object('t','delete_user_data leaves no rows', 'pass',
    (select count(*) from profiles where user_id=u)+(select count(*) from subscriptions where user_id=u)+(select count(*) from credit_balances where user_id=u)+(select count(*) from credit_ledger where user_id=u)=0, 'got', r);

  RAISE EXCEPTION 'RESULTS:%', out;
END $t$;
