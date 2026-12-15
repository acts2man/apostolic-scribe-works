-- Rate limiting for every metered AI tool (production readiness, 2026-12-15).
--
-- Credits already cap how much a member can spend in a month; this caps how fast,
-- so a stuck client, a script or a shared login cannot fire hundreds of model calls
-- in a burst. One counter per member covers every tool, including sermon and study
-- jobs (charge_ai_job goes through spend_credits). Owner and admins are exempt, as
-- they are from credits. Limits are rows in credit_settings, so they change without
-- a deploy.
--
-- spend_credits returns {ok:false, reason:'rate_limited', retry_after:<seconds>};
-- _shared/credits.ts turns that into HTTP 429.

INSERT INTO public.credit_settings (key, value) VALUES
  ('rate_per_minute', 20),
  ('rate_per_hour', 150),
  ('rate_per_day', 600)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.credit_balances
  ADD COLUMN IF NOT EXISTS rl_minute   timestamptz,
  ADD COLUMN IF NOT EXISTS rl_minute_n integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rl_hour     timestamptz,
  ADD COLUMN IF NOT EXISTS rl_hour_n   integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rl_day      timestamptz,
  ADD COLUMN IF NOT EXISTS rl_day_n    integer NOT NULL DEFAULT 0;

-- Fixed windows (this minute, this hour, this UTC day). Call with the member's
-- credit_balances row already locked (spend_credits does, through credit_row).
CREATE OR REPLACE FUNCTION public.credit_rate_hit(p_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  b public.credit_balances;
  m timestamptz := date_trunc('minute', now());
  h timestamptz := date_trunc('hour', now());
  d timestamptz := date_trunc('day', now());
  nm integer; nh integer; nd integer;
  lm integer; lh integer; ld integer;
BEGIN
  SELECT value INTO lm FROM public.credit_settings WHERE key = 'rate_per_minute';
  SELECT value INTO lh FROM public.credit_settings WHERE key = 'rate_per_hour';
  SELECT value INTO ld FROM public.credit_settings WHERE key = 'rate_per_day';
  SELECT * INTO b FROM public.credit_balances WHERE user_id = p_user_id;
  nm := CASE WHEN b.rl_minute = m THEN b.rl_minute_n ELSE 0 END;
  nh := CASE WHEN b.rl_hour   = h THEN b.rl_hour_n   ELSE 0 END;
  nd := CASE WHEN b.rl_day    = d THEN b.rl_day_n    ELSE 0 END;

  IF nm >= COALESCE(lm, 20) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'rate_limited',
      'retry_after', GREATEST(1, CEIL(EXTRACT(EPOCH FROM (m + interval '1 minute' - now())))::int),
      'message', 'That is a lot of requests in a short time. Please wait a minute and try again.');
  END IF;
  IF nh >= COALESCE(lh, 150) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'rate_limited',
      'retry_after', CEIL(EXTRACT(EPOCH FROM (h + interval '1 hour' - now())))::int,
      'message', 'You have reached the hourly limit. Please try again a little later.');
  END IF;
  IF nd >= COALESCE(ld, 600) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'rate_limited',
      'retry_after', CEIL(EXTRACT(EPOCH FROM (d + interval '1 day' - now())))::int,
      'message', 'You have reached today''s limit. It resets at midnight UTC.');
  END IF;

  UPDATE public.credit_balances SET
    rl_minute = m, rl_minute_n = nm + 1,
    rl_hour = h,   rl_hour_n = nh + 1,
    rl_day = d,    rl_day_n = nd + 1
  WHERE user_id = p_user_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.credit_rate_hit(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_rate_hit(uuid) TO service_role;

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

  b := public.credit_row(p_user_id);   -- locks the row for this transaction
  SELECT * INTO sub FROM public.subscriptions WHERE user_id = p_user_id;
  SELECT * INTO cat FROM public.plan_catalog WHERE plan = COALESCE(sub.plan, 'free');

  trial_live := b.trial_ends_at IS NOT NULL AND b.trial_ends_at > now() AND b.trial_credits > 0;
  plan_live  := b.plan_period_end IS NOT NULL AND b.plan_period_end > now();
  pack_live  := (b.pack_expires_at IS NULL OR b.pack_expires_at > now()) AND b.pack_credits > 0;

  -- Who may use which feature: the trial unlocks everything; packs unlock
  -- everything (an occasional user can pay as they go); otherwise the plan's
  -- groups, with 'victory' coming from the add-on.
  -- A trial unlocks only its plan's groups (the subscription is that plan while trialing).
  unlocked := pack_live
    OR (price.grp = 'victory' AND COALESCE(sub.victory_addon, false) AND COALESCE(sub.plan, 'free') <> 'free')
    OR (price.grp = ANY (COALESCE(cat.groups, '{}')));
  IF NOT unlocked THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'locked', 'group', price.grp,
      'message', CASE price.grp
        WHEN 'sermon'  THEN 'The Message Builder is part of the Minister plan, which starts with a 7-day free trial. See Plans, or add a credit pack.'
        WHEN 'victory' THEN 'Walk in Victory is an add-on to the Believer and Minister plans. See Plans to add it.'
        ELSE 'This is part of the Believer and Minister plans, each with a 7-day free trial. See Plans, or add a credit pack.'
      END);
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
