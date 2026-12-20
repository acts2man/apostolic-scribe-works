-- Exempt accounts (owner, 2026-12-20): a member an admin marks as exempt keeps the tools
-- of the plan set on their account (Nina Johnson: Believer + Walk in Victory, i.e. the Bible
-- Reader, Study Engine and Walk in Victory) with no credit cap and no billing. Not an admin:
-- credit_is_exempt (owner/admin, which also opens every tool and the admin checks) is unchanged.

ALTER TABLE public.credit_balances ADD COLUMN IF NOT EXISTS unlimited boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.credit_balances.unlimited IS
  'Exempt account: plan tools only, no credits taken, no rate limit. Set with admin_set_exempt.';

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

  -- Exempt member (credit_balances.unlimited, set by an admin): the plan still decides
  -- which tools open, but nothing is counted, charged or rate-limited (owner, 2026-12-20).
  -- The real AI cost is still recorded on ai_usage_events by the meter.
  IF EXISTS (SELECT 1 FROM public.credit_balances cb WHERE cb.user_id = p_user_id AND cb.unlimited) THEN
    RETURN jsonb_build_object('ok', true, 'spent', 0, 'ledger_id', NULL, 'unlimited', true);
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
    'unlimited',       COALESCE(b.unlimited, false),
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

-- Admin: turn an exempt account on or off. On: the plan (believer | minister) and the
-- Walk in Victory add-on are set on the account, unless it has a Stripe subscription
-- (then Stripe owns the plan and only the credit cap is lifted). Off: the cap returns,
-- and a plan an admin set (no Stripe subscription) goes back to Free.
CREATE OR REPLACE FUNCTION public.admin_set_exempt(p_user uuid, p_on boolean, p_plan text DEFAULT 'believer', p_victory boolean DEFAULT true)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.subscriptions;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'owner')) OR public.view_as_requested() THEN
    RAISE EXCEPTION 'admins only' USING errcode = '42501';
  END IF;
  IF p_plan NOT IN ('believer', 'minister') THEN RAISE EXCEPTION 'plan must be believer or minister'; END IF;
  PERFORM public.credit_row(p_user);
  UPDATE public.credit_balances SET unlimited = p_on, updated_at = now() WHERE user_id = p_user;
  SELECT * INTO s FROM public.subscriptions WHERE user_id = p_user;
  IF s.stripe_subscription_id IS NULL THEN
    INSERT INTO public.subscriptions (user_id, plan, victory_addon)
      VALUES (p_user, CASE WHEN p_on THEN p_plan ELSE 'free' END, p_on AND p_victory)
      ON CONFLICT (user_id) DO UPDATE SET plan = excluded.plan, victory_addon = excluded.victory_addon, updated_at = now();
  END IF;
  RETURN public.admin_exempt_status(p_user);
END $$;

CREATE OR REPLACE FUNCTION public.admin_exempt_status(p_user uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'owner')) THEN
    RAISE EXCEPTION 'admins only' USING errcode = '42501';
  END IF;
  RETURN (SELECT jsonb_build_object(
    'unlimited', COALESCE((SELECT unlimited FROM public.credit_balances WHERE user_id = p_user), false),
    'plan', COALESCE(s.plan, 'free'), 'victory_addon', COALESCE(s.victory_addon, false),
    'stripe', s.stripe_subscription_id IS NOT NULL)
    FROM (SELECT 1) x LEFT JOIN public.subscriptions s ON s.user_id = p_user);
END $$;

REVOKE ALL ON FUNCTION public.admin_set_exempt(uuid, boolean, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_exempt_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_exempt(uuid, boolean, text, boolean), public.admin_exempt_status(uuid) TO authenticated;
