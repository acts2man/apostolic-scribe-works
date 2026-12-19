-- Credits ×10 and yearly plans (owner, 2026-12-19).
--
-- 1. Every credit number is multiplied by 10, so one credit covers up to $0.005 of AI cost
--    instead of $0.05. Dollar prices, costs and margins do not change. Done once: the
--    credit_settings key 'credit_scale' marks it, and a second run skips the scaling.
--    Scaled: plan allowances, feature prices (not 'sermon', which is "per credit unit"; its
--    units come from SERMON_CREDITS in _shared/writing-complexity.ts, also ×10), the Walk in
--    Victory, trial, own-key and referral-gift amounts, every balance, every ledger row and
--    every referral credit reward, so history reads in the new units too.
-- 2. Yearly billing (two months free). A yearly plan is paid for a year but its credits come
--    a month at a time: credit_balances.plan_paid_through is the end of the paid year,
--    plan_cycle_anchor its start, and plan_period_end the end of the current month.
--    refresh_plan_credits() refills the month's allowance when a new month has begun, called
--    from spend_credits and credit_summary, so no scheduler is needed.

-- ── 1. ×10 ────────────────────────────────────────────────────────────────────
DO $scale$
BEGIN
  IF EXISTS (SELECT 1 FROM public.credit_settings WHERE key = 'credit_scale') THEN
    RAISE NOTICE 'credits already scaled; skipping';
    RETURN;
  END IF;

  UPDATE public.plan_catalog SET monthly_credits = monthly_credits * 10;
  UPDATE public.credit_prices SET credits = credits * 10 WHERE feature <> 'sermon';
  UPDATE public.credit_settings SET value = value * 10
   WHERE key IN ('victory_addon_credits', 'trial_credits', 'byo_credits', 'referral_gift_credits');

  UPDATE public.credit_balances SET
    trial_credits  = COALESCE(trial_credits, 0) * 10,
    plan_credits   = COALESCE(plan_credits, 0) * 10,
    plan_allowance = COALESCE(plan_allowance, 0) * 10,
    pack_credits   = COALESCE(pack_credits, 0) * 10;

  UPDATE public.credit_ledger SET delta = delta * 10;
  UPDATE public.credit_ledger l SET split = (
      SELECT jsonb_object_agg(e.k, CASE WHEN jsonb_typeof(e.v) = 'number' THEN to_jsonb((e.v #>> '{}')::numeric * 10) ELSE e.v END)
      FROM jsonb_each(l.split) AS e(k, v))
   WHERE l.split IS NOT NULL AND jsonb_typeof(l.split) = 'object' AND l.split <> '{}'::jsonb;

  UPDATE public.referral_commissions SET credits = credits * 10 WHERE credits IS NOT NULL;

  INSERT INTO public.credit_settings (key, value) VALUES ('credit_scale', 10);
END
$scale$;

UPDATE public.credit_prices SET label = 'Transcription (per minute)' WHERE feature = 'transcription';

-- ── 2. Yearly billing ─────────────────────────────────────────────────────────
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS billing_interval text NOT NULL DEFAULT 'month';
DO $c$ BEGIN
  ALTER TABLE public.subscriptions ADD CONSTRAINT subscriptions_billing_interval_check CHECK (billing_interval IN ('month', 'year'));
EXCEPTION WHEN duplicate_object THEN NULL; END $c$;

ALTER TABLE public.credit_balances
  ADD COLUMN IF NOT EXISTS plan_paid_through timestamptz,
  ADD COLUMN IF NOT EXISTS plan_cycle_anchor timestamptz;
COMMENT ON COLUMN public.credit_balances.plan_paid_through IS 'End of the paid billing period. For a yearly plan this is a year out, while plan_period_end is the end of the current month of credits.';
COMMENT ON COLUMN public.credit_balances.plan_cycle_anchor IS 'Start of the paid billing period; months of credits are counted from it.';

-- The end of the month of credits that contains now(): anchor + k months, never past the paid end.
CREATE OR REPLACE FUNCTION public.plan_month_end(p_anchor timestamptz, p_paid_through timestamptz)
 RETURNS timestamptz
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE k integer := 1; e timestamptz;
BEGIN
  IF p_anchor IS NULL OR p_paid_through IS NULL THEN RETURN p_paid_through; END IF;
  LOOP
    e := p_anchor + make_interval(months => k);
    EXIT WHEN e > now() OR e >= p_paid_through OR k >= 24;
    k := k + 1;
  END LOOP;
  RETURN LEAST(e, p_paid_through);
END;
$function$;

DROP FUNCTION IF EXISTS public.grant_plan_credits(uuid, integer, timestamptz, text, text);
CREATE OR REPLACE FUNCTION public.grant_plan_credits(p_user_id uuid, p_allowance integer, p_period_end timestamp with time zone, p_mode text, p_ref text, p_anchor timestamp with time zone DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b public.credit_balances; added integer; month_end timestamptz;
BEGIN
  IF p_ref IS NOT NULL AND EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'grant_plan' AND ref = p_ref) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;
  -- A period longer than a month (yearly billing) gives one month of credits at a time.
  month_end := CASE WHEN p_anchor IS NOT NULL AND p_period_end - p_anchor > interval '40 days'
                    THEN public.plan_month_end(p_anchor, p_period_end) ELSE p_period_end END;
  b := public.credit_row(p_user_id);
  IF p_mode = 'topup' AND b.plan_period_end IS NOT NULL AND b.plan_period_end > now() THEN
    added := GREATEST(p_allowance - b.plan_allowance, 0);
    UPDATE public.credit_balances SET plan_credits = plan_credits + added, plan_allowance = GREATEST(plan_allowance, p_allowance),
      plan_period_end = GREATEST(plan_period_end, month_end),
      plan_paid_through = p_period_end, plan_cycle_anchor = COALESCE(p_anchor, plan_cycle_anchor),
      updated_at = now() WHERE user_id = p_user_id;
  ELSE
    added := p_allowance;
    UPDATE public.credit_balances SET plan_credits = p_allowance, plan_allowance = p_allowance,
      plan_period_end = month_end, plan_paid_through = p_period_end, plan_cycle_anchor = p_anchor,
      trial_credits = 0,
      trial_ends_at = CASE WHEN trial_ends_at > now() THEN now() ELSE trial_ends_at END,
      updated_at = now() WHERE user_id = p_user_id;
  END IF;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'grant_plan', added, jsonb_build_object('plan', added), p_ref);
  RETURN jsonb_build_object('ok', true, 'added', added, 'period_end', month_end);
END;
$function$;
REVOKE ALL ON FUNCTION public.grant_plan_credits(uuid, integer, timestamptz, text, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_plan_credits(uuid, integer, timestamptz, text, text, timestamptz) TO service_role;

-- A yearly plan's next month: when the month of credits has ended but the paid year has not,
-- reset the plan credits to the allowance (monthly credits do not roll over) and move on.
-- Idempotent per month through the ledger ref; cheap when there is nothing to do.
CREATE OR REPLACE FUNCTION public.refresh_plan_credits(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b public.credit_balances; s public.subscriptions; new_end timestamptz; month_ref text;
BEGIN
  IF p_user_id IS NULL OR NOT EXISTS (
       SELECT 1 FROM public.credit_balances
        WHERE user_id = p_user_id AND plan_paid_through IS NOT NULL AND plan_paid_through > now()
          AND plan_period_end IS NOT NULL AND plan_period_end <= now() AND plan_allowance > 0
          -- only a period longer than a month (yearly billing) is handed out month by month
          AND plan_cycle_anchor IS NOT NULL AND plan_paid_through - plan_cycle_anchor > interval '40 days') THEN
    RETURN jsonb_build_object('ok', true, 'refreshed', false);
  END IF;
  SELECT * INTO s FROM public.subscriptions WHERE user_id = p_user_id;
  IF s.stripe_subscription_id IS NULL OR COALESCE(s.plan, 'free') = 'free' THEN
    RETURN jsonb_build_object('ok', true, 'refreshed', false);
  END IF;
  SELECT * INTO b FROM public.credit_balances WHERE user_id = p_user_id FOR UPDATE;
  IF b.plan_period_end > now() OR b.plan_paid_through <= now() THEN
    RETURN jsonb_build_object('ok', true, 'refreshed', false);   -- another call got here first
  END IF;
  new_end := public.plan_month_end(b.plan_cycle_anchor, b.plan_paid_through);
  IF new_end <= now() THEN
    RETURN jsonb_build_object('ok', true, 'refreshed', false);
  END IF;
  month_ref := 'month:' || s.stripe_subscription_id || ':' || to_char(new_end AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS');
  UPDATE public.credit_balances SET plan_credits = plan_allowance, plan_period_end = new_end, updated_at = now()
   WHERE user_id = p_user_id;
  IF NOT EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'grant_plan' AND credit_ledger.ref = month_ref) THEN
    INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
    VALUES (p_user_id, 'grant_plan', b.plan_allowance, jsonb_build_object('plan', b.plan_allowance), month_ref);
  END IF;
  RETURN jsonb_build_object('ok', true, 'refreshed', true, 'period_end', new_end, 'added', b.plan_allowance);
END;
$function$;
REVOKE ALL ON FUNCTION public.refresh_plan_credits(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_plan_credits(uuid) TO service_role;

-- spend_credits, credit_summary, my_credits: refresh first (the last two are no longer STABLE, as they may write).
CREATE OR REPLACE FUNCTION public.spend_credits(p_user_id uuid, p_feature text, p_units numeric DEFAULT 1, p_ref text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  price public.credit_prices;
  sub   public.subscriptions;
  cat   public.plan_catalog;
  b     public.credit_balances;
  cost  integer;
  trial_live boolean; plan_live boolean; pack_live boolean;
  avail_trial integer; avail_plan integer; avail_pack integer;
  take_trial integer := 0; take_plan integer := 0; take_pack integer := 0;
  left_to_take integer;
  unlocked boolean;
  ledger_id bigint;
  rl jsonb;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'no_user', 'message', 'Please sign in to use this.');
  END IF;

  SELECT * INTO price FROM public.credit_prices WHERE feature = p_feature;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'unknown_feature',
      'message', 'This feature is not available right now.');
  END IF;

  IF public.credit_is_exempt(p_user_id) THEN
    RETURN jsonb_build_object('ok', true, 'spent', 0, 'ledger_id', NULL, 'exempt', true);
  END IF;

  cost := GREATEST(1, CEIL(price.credits * GREATEST(COALESCE(p_units, 1), 0))::integer);
  IF price.credits = 0 THEN cost := 0; END IF;

  -- A yearly plan's next month of credits, if that month has started (2026-12-19).
  PERFORM public.refresh_plan_credits(p_user_id);
  b := public.credit_row(p_user_id);   -- locks the row for this transaction
  SELECT * INTO sub FROM public.subscriptions WHERE user_id = p_user_id;
  SELECT * INTO cat FROM public.plan_catalog WHERE plan = COALESCE(sub.plan, 'free');

  trial_live := b.trial_ends_at IS NOT NULL AND b.trial_ends_at > now() AND b.trial_credits > 0;
  plan_live  := b.plan_period_end IS NOT NULL AND b.plan_period_end > now();
  pack_live  := (b.pack_expires_at IS NULL OR b.pack_expires_at > now()) AND b.pack_credits > 0;

  -- Who may use which feature: the plan's groups, with 'victory' coming from the
  -- add-on. A trial unlocks only its plan's groups (the subscription is that plan
  -- while trialing). Credit packs only add credits; they never unlock a tool the
  -- plan does not include (owner's decision, 2026-12-15).
  unlocked := (price.grp = 'victory' AND COALESCE(sub.victory_addon, false) AND COALESCE(sub.plan, 'free') <> 'free')
    OR (price.grp = ANY (COALESCE(cat.groups, '{}')));
  IF NOT unlocked THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'locked', 'group', price.grp,
      'message', CASE price.grp
        WHEN 'sermon'  THEN 'The Message Builder is part of the Minister plan, which starts with a 7-day free trial. See Plans.'
        WHEN 'victory' THEN 'Walk in Victory is an add-on to the Believer and Minister plans. See Plans to add it.'
        ELSE 'This is part of the Believer and Minister plans, each with a 7-day free trial. See Plans.'
      END);
  END IF;

  IF public.byo_covers(p_user_id, p_feature) THEN
    rl := public.credit_rate_hit(p_user_id);
    IF NOT COALESCE((rl ->> 'ok')::boolean, false) THEN RETURN rl; END IF;
    RETURN jsonb_build_object('ok', true, 'spent', 0, 'ledger_id', NULL, 'byo', true);
  END IF;

  -- Own-key plan paid for but no key saved yet: say so, rather than quietly spending the
  -- small allowance that is meant for read aloud and transcription (2026-12-18).
  IF p_feature NOT IN ('read_aloud', 'transcription', 'embedding') AND EXISTS (
       SELECT 1 FROM public.byo_plans bp WHERE bp.user_id = p_user_id AND bp.eligible AND bp.active AND bp.key_cipher IS NULL) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'byo_no_key',
      'message', 'Your own-key plan is active, but no Anthropic key is saved yet. Add it under My account, Own key.');
  END IF;

  avail_trial := CASE WHEN trial_live THEN b.trial_credits ELSE 0 END;
  avail_plan  := CASE WHEN plan_live  THEN b.plan_credits  ELSE 0 END;
  avail_pack  := CASE WHEN pack_live  THEN b.pack_credits  ELSE 0 END;

  IF avail_trial + avail_plan + avail_pack < cost THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'no_credits', 'needed', cost,
      'remaining', avail_trial + avail_plan + avail_pack,
      'message', format('This needs %s and you have %s left. Add a credit pack or move to a bigger plan under My account.',
                        cost || CASE WHEN cost = 1 THEN ' credit' ELSE ' credits' END,
                        avail_trial + avail_plan + avail_pack));
  END IF;

  -- Rate limit (per member, every metered tool together). Counted only for a spend
  -- that would go ahead, so a locked tool or an empty balance never uses it up.
  rl := public.credit_rate_hit(p_user_id);
  IF NOT COALESCE((rl ->> 'ok')::boolean, false) THEN
    RETURN rl;
  END IF;

  -- Free background work (learning from corrections, profile building, embeddings):
  -- plan-checked and rate-limited above, but nothing to take and nothing to record.
  IF cost = 0 THEN
    RETURN jsonb_build_object('ok', true, 'spent', 0, 'ledger_id', NULL);
  END IF;

  left_to_take := cost;
  take_trial := LEAST(avail_trial, left_to_take); left_to_take := left_to_take - take_trial;
  take_plan  := LEAST(avail_plan,  left_to_take); left_to_take := left_to_take - take_plan;
  take_pack  := LEAST(avail_pack,  left_to_take);

  UPDATE public.credit_balances SET
    trial_credits = trial_credits - take_trial,
    plan_credits  = plan_credits  - take_plan,
    pack_credits  = pack_credits  - take_pack,
    updated_at    = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.credit_ledger (user_id, kind, delta, split, feature, ref)
  VALUES (p_user_id, 'spend', -cost,
          jsonb_build_object('trial', take_trial, 'plan', take_plan, 'pack', take_pack), p_feature, p_ref)
  RETURNING id INTO ledger_id;

  RETURN jsonb_build_object('ok', true, 'spent', cost, 'ledger_id', ledger_id,
    'remaining', avail_trial + avail_plan + avail_pack - cost);
END;
$function$;

CREATE OR REPLACE FUNCTION public.credit_summary(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  b public.credit_balances;
  s public.subscriptions;
  trial_live boolean;
  plan_live boolean;
  pack_live boolean;
BEGIN
  PERFORM public.refresh_plan_credits(p_user_id);
  SELECT * INTO b FROM public.credit_balances WHERE user_id = p_user_id;
  SELECT * INTO s FROM public.subscriptions WHERE user_id = p_user_id;
  trial_live := b.trial_ends_at IS NOT NULL AND b.trial_ends_at > now() AND COALESCE(b.trial_credits, 0) > 0;
  plan_live  := b.plan_period_end IS NOT NULL AND b.plan_period_end > now();
  pack_live  := b.pack_expires_at IS NULL OR b.pack_expires_at > now();
  RETURN jsonb_build_object(
    'exempt',          public.credit_is_exempt(p_user_id),
    'plan',            COALESCE(s.plan, 'free'),
    'victory_addon',   COALESCE(s.victory_addon, false),
    'trial',           CASE WHEN trial_live THEN b.trial_credits ELSE 0 END,
    'trial_ends_at',   b.trial_ends_at,
    'plan_credits',    CASE WHEN plan_live THEN b.plan_credits ELSE 0 END,
    'plan_allowance',  COALESCE(b.plan_allowance, 0),
    'plan_period_end', b.plan_period_end,
    'billing',         COALESCE(s.billing_interval, 'month'),
    'plan_paid_through', b.plan_paid_through,
    'pack',            CASE WHEN pack_live THEN COALESCE(b.pack_credits, 0) ELSE 0 END,
    'pack_expires_at', b.pack_expires_at,
    'total',           (CASE WHEN trial_live THEN b.trial_credits ELSE 0 END)
                     + (CASE WHEN plan_live THEN b.plan_credits ELSE 0 END)
                     + (CASE WHEN pack_live THEN COALESCE(b.pack_credits, 0) ELSE 0 END)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.my_credits()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when public.effective_uid() is null then null else public.credit_summary(public.effective_uid()) end;
$function$;

-- end_plan_credits clears the yearly fields too; trial default follows the ×10.
CREATE OR REPLACE FUNCTION public.end_plan_credits(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.credit_row(p_user_id);
  UPDATE public.credit_balances SET plan_credits = 0, plan_allowance = 0, plan_period_end = now(),
         plan_paid_through = NULL, plan_cycle_anchor = NULL,
         trial_credits = 0, trial_ends_at = CASE WHEN trial_ends_at > now() THEN now() ELSE trial_ends_at END,
         updated_at = now()
   WHERE user_id = p_user_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.grant_trial_credits(p_user_id uuid, p_ends_at timestamp with time zone, p_ref text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n integer;
BEGIN
  IF p_ref IS NOT NULL AND EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'grant_trial' AND ref = p_ref) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;
  SELECT value INTO n FROM public.credit_settings WHERE key = 'trial_credits';
  n := COALESCE(n, 750);
  PERFORM public.credit_row(p_user_id);
  UPDATE public.credit_balances SET trial_credits = n, trial_ends_at = p_ends_at, updated_at = now()
   WHERE user_id = p_user_id;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'grant_trial', n, jsonb_build_object('trial', n), p_ref);
  RETURN jsonb_build_object('ok', true, 'added', n);
END;
$function$;

-- Admin cost views: a credit is worth $0.005 now.
CREATE OR REPLACE FUNCTION public.admin_api_usage_by_user(p_days integer DEFAULT 30)
 RETURNS TABLE(user_id uuid, email text, display_name text, plan text, calls bigint, input_tokens bigint, output_tokens bigint, cost_usd numeric, credits_spent numeric, credit_value_usd numeric, margin_usd numeric, last_call timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  RETURN QUERY
  WITH u AS (
    SELECT e.user_id, count(*) AS calls, sum(e.input_tokens + e.cache_read_tokens + e.cache_write_tokens) AS it,
           sum(e.output_tokens) AS ot, sum(e.cost_usd) AS cost, max(e.created_at) AS last_call
    FROM ai_usage_events e
    WHERE e.created_at >= now() - make_interval(days => p_days) AND e.user_id IS NOT NULL
    GROUP BY e.user_id
  ), c AS (
    SELECT l.user_id, sum(-l.delta)::numeric AS credits
    FROM credit_ledger l
    WHERE l.kind = 'spend' AND l.refunded_at IS NULL AND l.created_at >= now() - make_interval(days => p_days)
    GROUP BY l.user_id
  ), ids AS (SELECT u.user_id FROM u UNION SELECT c.user_id FROM c)
  SELECT ids.user_id, au.email::text, p.display_name, COALESCE(s.plan, 'free'),
         COALESCE(u.calls, 0)::bigint, COALESCE(u.it, 0)::bigint, COALESCE(u.ot, 0)::bigint,
         COALESCE(u.cost, 0)::numeric, COALESCE(c.credits, 0)::numeric, COALESCE(c.credits, 0) * 0.005,
         COALESCE(c.credits, 0) * 0.005 - COALESCE(u.cost, 0), u.last_call
  FROM ids
  LEFT JOIN u ON u.user_id = ids.user_id
  LEFT JOIN c ON c.user_id = ids.user_id
  LEFT JOIN auth.users au ON au.id = ids.user_id
  LEFT JOIN profiles p ON p.user_id = ids.user_id
  LEFT JOIN subscriptions s ON s.user_id = ids.user_id
  ORDER BY COALESCE(u.cost, 0) DESC;
END $function$;

CREATE OR REPLACE FUNCTION public.admin_user_api_breakdown(p_user uuid, p_days integer DEFAULT 30)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
DECLARE out jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  WITH ev AS (
    SELECT e.*, COALESCE(e.feature, j.job_type, e.function_name) AS feat
    FROM ai_usage_events e LEFT JOIN ai_jobs j ON j.id = e.job_id
    WHERE e.user_id = p_user AND e.created_at >= now() - make_interval(days => p_days)
  ), led AS (
    SELECT COALESCE(l.feature, 'other') AS feat, sum(-l.delta) AS credits, count(*) AS charges
    FROM credit_ledger l
    WHERE l.user_id = p_user AND l.kind = 'spend' AND l.refunded_at IS NULL
      AND l.created_at >= now() - make_interval(days => p_days)
    GROUP BY 1
  ), evf AS (
    SELECT feat, count(*) AS calls, sum(cost_usd) AS cost,
           sum(input_tokens + cache_read_tokens + cache_write_tokens) AS it, sum(output_tokens) AS ot
    FROM ev GROUP BY feat
  ), feats AS (
    SELECT COALESCE(evf.feat, led.feat) AS feature, COALESCE(evf.calls, 0) AS calls,
           COALESCE(evf.cost, 0) AS cost_usd, COALESCE(evf.it, 0) AS input_tokens, COALESCE(evf.ot, 0) AS output_tokens,
           COALESCE(led.credits, 0) AS credits, COALESCE(led.charges, 0) AS charges,
           COALESCE(led.credits, 0) * 0.005 AS credit_value_usd,
           COALESCE(led.credits, 0) * 0.005 - COALESCE(evf.cost, 0) AS margin_usd
    FROM evf FULL JOIN led ON led.feat = evf.feat
  )
  SELECT jsonb_build_object(
    'by_feature', COALESCE((SELECT jsonb_agg(to_jsonb(f) ORDER BY f.cost_usd DESC) FROM feats f), '[]'::jsonb),
    'by_model', COALESCE((SELECT jsonb_agg(m ORDER BY m.cost_usd DESC) FROM (
        SELECT provider, model, count(*) AS calls, sum(input_tokens) AS input_tokens, sum(output_tokens) AS output_tokens,
               sum(cache_read_tokens) AS cache_read_tokens, sum(cache_write_tokens) AS cache_write_tokens, sum(cost_usd) AS cost_usd
        FROM ev GROUP BY provider, model) m), '[]'::jsonb),
    'by_function', COALESCE((SELECT jsonb_agg(x ORDER BY x.cost_usd DESC) FROM (
        SELECT function_name, count(*) AS calls, sum(cost_usd) AS cost_usd FROM ev GROUP BY function_name) x), '[]'::jsonb),
    'recent', COALESCE((SELECT jsonb_agg(r) FROM (
        SELECT created_at, function_name, feat AS feature, label, provider, operation, model, input_tokens, output_tokens,
               cache_read_tokens, cache_write_tokens, units, units_kind, cost_usd, duration_ms, status_code
        FROM ev ORDER BY created_at DESC LIMIT 100) r), '[]'::jsonb)
  ) INTO out;
  RETURN out;
END $function$;

-- Referral gift default follows the ×10 (the setting itself was scaled above).
CREATE OR REPLACE FUNCTION public.referral_lookup(p_code text, p_count boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE a public.referral_affiliates; c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
BEGIN
  IF public.referral_setting('referral_enabled', 0) = 0 OR length(c) < 4 THEN
    RETURN jsonb_build_object('valid', false);
  END IF;
  SELECT * INTO a FROM public.referral_affiliates WHERE code = c AND status = 'active';
  IF NOT FOUND THEN RETURN jsonb_build_object('valid', false); END IF;
  IF p_count THEN
    INSERT INTO public.referral_clicks (code, day, clicks) VALUES (c, current_date, 1)
    ON CONFLICT (code, day) DO UPDATE SET clicks = public.referral_clicks.clicks + 1;
  END IF;
  RETURN jsonb_build_object(
    'valid', true, 'code', c,
    'name', CASE WHEN a.show_name THEN public.referral_display_name(a.user_id) END,
    'gift_credits', public.referral_setting('referral_gift_credits', 500),
    'window_days', public.referral_setting('referral_window_days', 60));
END;
$function$;

CREATE OR REPLACE FUNCTION public.my_referrals()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE uid uuid := public.effective_uid(); a public.referral_affiliates; s jsonb; inviter jsonb;
BEGIN
  IF uid IS NULL THEN RETURN NULL; END IF;
  s := jsonb_build_object(
    'enabled', public.referral_setting('referral_enabled', 0) = 1,
    'cash_rate_pct', public.referral_setting('referral_cash_rate_pct', 15),
    'credit_rate_pct', public.referral_setting('referral_credit_rate_pct', 30),
    'hold_days', public.referral_setting('referral_hold_days', 30),
    'min_payout_cents', public.referral_setting('referral_min_payout_cents', 5000),
    'window_days', public.referral_setting('referral_window_days', 60),
    'gift_credits', public.referral_setting('referral_gift_credits', 500),
    'staff', public.credit_is_exempt(uid));
  SELECT jsonb_build_object('name', public.referral_display_name(r.user_id)) INTO inviter
    FROM public.referrals r JOIN public.referral_affiliates fa ON fa.user_id = r.user_id AND fa.show_name
   WHERE r.referred_user_id = uid LIMIT 1;
  SELECT * INTO a FROM public.referral_affiliates WHERE user_id = uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('settings', s, 'joined', false, 'invited_by', inviter);
  END IF;
  IF a.custom_cash_rate_pct IS NOT NULL THEN s := s || jsonb_build_object('cash_rate_pct', a.custom_cash_rate_pct); END IF;
  IF a.custom_credit_rate_pct IS NOT NULL THEN s := s || jsonb_build_object('credit_rate_pct', a.custom_credit_rate_pct); END IF;
  RETURN jsonb_build_object(
    'settings', s, 'joined', true, 'invited_by', inviter,
    'affiliate', jsonb_build_object('code', a.code, 'reward', a.reward, 'show_name', a.show_name, 'status', a.status,
                                    'payouts_ready', a.payouts_ready, 'joined_at', a.created_at),
    'totals', jsonb_build_object(
      'clicks', COALESCE((SELECT sum(clicks) FROM public.referral_clicks WHERE code = a.code), 0),
      'signed_up', (SELECT count(*) FROM public.referrals WHERE user_id = uid AND status <> 'rejected'),
      'trialing', (SELECT count(*) FROM public.referrals WHERE user_id = uid AND status = 'trialing'),
      'paying', (SELECT count(*) FROM public.referrals WHERE user_id = uid AND status IN ('active', 'review')),
      'cash_held_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid AND status = 'held'), 0),
      'cash_payable_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid AND status = 'payable'), 0),
      'cash_paid_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid AND status = 'paid'), 0),
      'credits_earned', COALESCE((SELECT sum(credits) FROM public.referral_commissions WHERE user_id = uid AND status = 'credited'), 0),
      'this_month_cash_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid
                                           AND status IN ('held', 'payable', 'paid') AND created_at >= date_trunc('month', now())), 0),
      'this_month_credits', COALESCE((SELECT sum(credits) FROM public.referral_commissions WHERE user_id = uid
                                        AND status = 'credited' AND created_at >= date_trunc('month', now())), 0)),
    'people', COALESCE((SELECT jsonb_agg(x ORDER BY x->>'since' DESC) FROM (
        SELECT jsonb_build_object(
          'name', COALESCE(public.referral_first_name(r.referred_user_id), 'Someone you invited'),
          'plan', (SELECT plan FROM public.subscriptions WHERE user_id = r.referred_user_id),
          'status', r.status, 'since', r.created_at, 'first_paid_at', r.first_paid_at) AS x
        FROM public.referrals r WHERE r.user_id = uid AND r.status <> 'rejected' LIMIT 200) q), '[]'::jsonb),
    'recent', COALESCE((SELECT jsonb_agg(x ORDER BY x->>'at' DESC) FROM (
        SELECT jsonb_build_object('at', c.created_at, 'reward', c.reward, 'cash_cents', c.cash_cents, 'credits', c.credits,
                                  'status', c.status, 'available_at', c.available_at,
                                  'name', COALESCE(public.referral_first_name(r.referred_user_id), 'Someone you invited')) AS x
        FROM public.referral_commissions c JOIN public.referrals r ON r.id = c.referral_id
        WHERE c.user_id = uid ORDER BY c.created_at DESC LIMIT 50) q), '[]'::jsonb));
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_referral_action(p_action text, p_args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE k text; v integer; r public.referrals; c record; lid bigint;
BEGIN
  IF NOT public.credit_is_exempt(auth.uid()) OR public.view_as_requested() THEN RAISE EXCEPTION 'admins only' USING errcode = '42501'; END IF;
  IF p_action = 'set_setting' THEN
    k := p_args->>'key'; v := (p_args->>'value')::integer;
    IF k NOT IN ('referral_enabled', 'referral_cash_rate_pct', 'referral_credit_rate_pct', 'referral_hold_days',
                 'referral_min_payout_cents', 'referral_window_days', 'referral_gift_credits') OR v IS NULL OR v < 0 THEN
      RAISE EXCEPTION 'bad setting';
    END IF;
    INSERT INTO public.credit_settings (key, value) VALUES (k, v) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
  ELSIF p_action = 'affiliate' THEN
    UPDATE public.referral_affiliates SET
      status = COALESCE(p_args->>'status', status),
      custom_cash_rate_pct = CASE WHEN (p_args->>'clear_rates')::boolean THEN NULL ELSE COALESCE((p_args->>'cash_rate')::integer, custom_cash_rate_pct) END,
      custom_credit_rate_pct = CASE WHEN (p_args->>'clear_rates')::boolean THEN NULL ELSE COALESCE((p_args->>'credit_rate')::integer, custom_credit_rate_pct) END,
      updated_at = now()
    WHERE user_id = (p_args->>'user_id')::uuid;
    IF p_args->>'status' = 'banned' THEN
      UPDATE public.referral_commissions SET status = 'void', reverse_reason = 'referrer banned', reversed_at = now()
       WHERE user_id = (p_args->>'user_id')::uuid AND status IN ('held', 'payable');
    END IF;
  ELSIF p_action = 'approve' THEN
    UPDATE public.referrals SET status = CASE WHEN first_paid_at IS NULL THEN 'trialing' ELSE 'active' END,
      reject_reason = NULL, updated_at = now()
    WHERE id = (p_args->>'referral_id')::uuid AND status = 'review'
    RETURNING * INTO r;
    IF FOUND AND r.first_paid_at IS NOT NULL THEN
      -- Approval releases what the review held back: credit rewards at once, and the invited
      -- member's gift. (Before 2026-12-18 these waited for the NEXT paid invoice, or forever.)
      FOR c IN SELECT id, user_id, credits, stripe_invoice_id FROM public.referral_commissions
                WHERE referral_id = r.id AND reward = 'credits' AND status = 'held' LOOP
        lid := public.grant_referral_credits(c.user_id, c.credits, 'ref:' || c.stripe_invoice_id);
        UPDATE public.referral_commissions SET status = 'credited', credit_ledger_id = lid WHERE id = c.id;
      END LOOP;
      v := public.referral_setting('referral_gift_credits', 500);
      IF r.gift_granted_at IS NULL AND r.referred_user_id IS NOT NULL AND v > 0 THEN
        PERFORM public.grant_referral_credits(r.referred_user_id, v, 'gift:' || r.id);
        UPDATE public.referrals SET gift_granted_at = now() WHERE id = r.id;
      END IF;
    END IF;
  ELSIF p_action = 'reject' THEN
    UPDATE public.referrals SET status = 'rejected', reject_reason = COALESCE(p_args->>'reason', 'rejected by admin'), updated_at = now()
    WHERE id = (p_args->>'referral_id')::uuid;
    UPDATE public.referral_commissions SET status = 'void', reverse_reason = 'referral rejected', reversed_at = now()
    WHERE referral_id = (p_args->>'referral_id')::uuid AND status IN ('held', 'payable');
  ELSE
    RAISE EXCEPTION 'unknown action';
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$function$;
