-- Credits test (×10 units since 2026-12-19): plan gating, 402 out of credits, spend, refund, rate limit (429), yearly refills, webhook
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

  PERFORM grant_plan_credits(u, 1500, now()+interval '30 days', 'renew', 'in_test_1');
  PERFORM grant_plan_credits(u, 1500, now()+interval '30 days', 'renew', 'in_test_1');
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','same invoice granted twice -> 1500 once (webhook replay)', 'pass', b.plan_credits=1500, 'got', b.plan_credits);

  r := spend_credits(u, 'sermon', 80, null);
  out := out || jsonb_build_object('t','believer cannot use Message Builder', 'pass', r->>'reason'='locked', 'got', r->>'reason');

  r := spend_credits(u, 'study', 1, 'req1'); led := (r->>'ledger_id')::bigint;
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','study spends 60 credits', 'pass', (r->>'spent')::int=60 and b.plan_credits=1440, 'got', jsonb_build_object('spent',r->'spent','left',b.plan_credits));

  PERFORM refund_credits(led); PERFORM refund_credits(led);
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','refund restores once, double refund ignored', 'pass', b.plan_credits=1500, 'got', b.plan_credits);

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

  PERFORM grant_pack_credits(u, 500, 'cs_test_pack'); PERFORM grant_pack_credits(u, 500, 'cs_test_pack');
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','pack grant replayed -> 500 once', 'pass', b.pack_credits=500, 'got', b.pack_credits);

  r := spend_credits(u, 'victory_chat', 1, null);
  out := out || jsonb_build_object('t','Victory without add-on is locked', 'pass', r->>'reason'='locked', 'got', coalesce(r->>'reason', r::text));

  -- plan period over: plan credits are not usable, pack still is
  UPDATE credit_balances SET plan_period_end = now() - interval '1 minute', rl_minute_n = 0 WHERE user_id=u;
  r := spend_credits(u, 'study', 1, null);
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','expired plan period: spend comes from the pack only', 'pass', (r->>'ok')::boolean and b.pack_credits=440, 'got', jsonb_build_object('r',r,'pack',b.pack_credits));

  -- minister + trial: trial bucket is spent first
  UPDATE subscriptions SET plan='minister' WHERE user_id=u;
  PERFORM grant_trial_credits(u, now()+interval '7 days', 'trial_test');
  PERFORM grant_trial_credits(u, now()+interval '7 days', 'trial_test');
  r := spend_credits(u, 'sermon', 80, null);
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','minister trial: sermon (Full, 80) taken from 750 trial credits, trial replay ignored', 'pass', (r->>'ok')::boolean and b.trial_credits=670 and b.pack_credits=440, 'got', jsonb_build_object('r',r,'trial',b.trial_credits,'pack',b.pack_credits));

  -- yearly billing: one month of credits at a time, the next month refills itself
  UPDATE subscriptions SET stripe_subscription_id = 'sub_rollback_test', billing_interval = 'year' WHERE user_id=u;
  PERFORM grant_plan_credits(u, 4000, now()+interval '325 days', 'reset', 'in_test_year', now()-interval '40 days');
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','yearly invoice grants one month (ends at anchor + 2 months)', 'pass',
     b.plan_credits=4000 and b.plan_period_end = b.plan_cycle_anchor + interval '2 months' and b.plan_paid_through > now() + interval '300 days',
     'got', jsonb_build_object('plan',b.plan_credits,'end',b.plan_period_end,'paid',b.plan_paid_through));
  UPDATE credit_balances SET plan_credits = 10, plan_period_end = now() - interval '1 second' WHERE user_id=u;
  r := credit_summary(u);
  r := credit_summary(u);
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  SELECT count(*) INTO n FROM credit_ledger WHERE user_id=u AND ref LIKE 'month:sub_rollback_test:%';
  out := out || jsonb_build_object('t','yearly: next month refills to the allowance once (no roll-over)', 'pass',
     b.plan_credits=4000 and b.plan_period_end > now() and n=1, 'got', jsonb_build_object('plan',b.plan_credits,'end',b.plan_period_end,'grants',n));

  -- monthly -> yearly mid-month: the paid year starts with a full month (2026-12-20 fix),
  -- and a plan change inside that year (same anchor) is still a top-up.
  UPDATE subscriptions SET plan='believer' WHERE user_id=u;
  PERFORM grant_plan_credits(u, 1500, now()+interval '20 days', 'reset', 'in_test_month', now()-interval '10 days');
  UPDATE credit_balances SET plan_credits = 100 WHERE user_id=u;
  PERFORM grant_plan_credits(u, 1500, now()+interval '365 days', 'topup', 'in_test_to_year', now());
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','monthly -> yearly starts a full month of credits', 'pass',
     b.plan_credits=1500 and b.plan_period_end = now() + interval '1 month', 'got', jsonb_build_object('plan',b.plan_credits,'end',b.plan_period_end));
  UPDATE credit_balances SET plan_credits = 1000 WHERE user_id=u;
  PERFORM grant_plan_credits(u, 3500, now()+interval '365 days', 'topup', 'in_test_year_up', now());
  SELECT * INTO b FROM credit_balances WHERE user_id=u;
  out := out || jsonb_build_object('t','yearly Believer -> Minister tops up the difference', 'pass',
     b.plan_credits=3000 and b.plan_allowance=3500, 'got', jsonb_build_object('plan',b.plan_credits,'allow',b.plan_allowance));

  -- delete-account path
  r := delete_user_data(u);
  out := out || jsonb_build_object('t','delete_user_data leaves no rows', 'pass',
    (select count(*) from profiles where user_id=u)+(select count(*) from subscriptions where user_id=u)+(select count(*) from credit_balances where user_id=u)+(select count(*) from credit_ledger where user_id=u)=0, 'got', r);

  RAISE EXCEPTION 'RESULTS:%', out;
END $t$;
