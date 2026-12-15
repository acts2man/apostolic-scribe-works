-- Trials move from sign-up to the paid plans (owner's rule, 2026-12-15).
--
-- Before: every new account got 75 trial credits for 7 days that unlocked every tool.
-- Now:    Free has no trial. Believer and Minister each start with a 7-day free trial,
--         run by Stripe (create-checkout sets trial_period_days, once per person).
--         While the subscription is trialing, the stripe-webhook grants the trial
--         allowance (credit_settings.trial_credits, 75) into the trial bucket, ending
--         when the Stripe trial ends. The first paid invoice then grants the plan's
--         full monthly credits as before.
--
-- The trial bucket no longer unlocks every tool: what a trial may use is the plan's
-- own groups (the subscription is plan = believer/minister while trialing).

-- 1. New accounts start with an empty balance and no grant.
CREATE OR REPLACE FUNCTION public.handle_new_user_credits()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.credit_balances (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 2. Trial credits for a trialing Believer/Minister subscription. Idempotent by ref
--    (the Stripe subscription id), so one subscription grants its trial once.
CREATE OR REPLACE FUNCTION public.grant_trial_credits(
  p_user_id uuid, p_ends_at timestamptz, p_ref text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF p_ref IS NOT NULL AND EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'grant_trial' AND ref = p_ref) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;
  SELECT value INTO n FROM public.credit_settings WHERE key = 'trial_credits';
  n := COALESCE(n, 75);
  PERFORM public.credit_row(p_user_id);
  UPDATE public.credit_balances SET trial_credits = n, trial_ends_at = p_ends_at, updated_at = now()
   WHERE user_id = p_user_id;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'grant_trial', n, jsonb_build_object('trial', n), p_ref);
  RETURN jsonb_build_object('ok', true, 'added', n);
END;
$$;

-- 3. Has this person already had a plan trial (or paid for a plan)? create-checkout asks
--    before offering trial days. The old sign-up grants (ref 'signup') do not count.
CREATE OR REPLACE FUNCTION public.had_plan_trial(p_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.credit_ledger
     WHERE user_id = p_user_id
       AND ((kind = 'grant_trial' AND ref IS DISTINCT FROM 'signup') OR kind = 'grant_plan')
  );
$$;

-- 4. A subscription that ends (including one cancelled during its trial) stops its
--    plan credits and its trial credits. Packs are untouched.
CREATE OR REPLACE FUNCTION public.end_plan_credits(p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.credit_row(p_user_id);
  UPDATE public.credit_balances SET plan_credits = 0, plan_allowance = 0, plan_period_end = now(),
         trial_credits = 0, trial_ends_at = CASE WHEN trial_ends_at > now() THEN now() ELSE trial_ends_at END,
         updated_at = now()
   WHERE user_id = p_user_id;
END;
$$;

-- 5. A paid plan period replaces any trial that is still running.
CREATE OR REPLACE FUNCTION public.grant_plan_credits(
  p_user_id uuid, p_allowance integer, p_period_end timestamptz, p_mode text, p_ref text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.credit_balances; added integer;
BEGIN
  IF p_ref IS NOT NULL AND EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'grant_plan' AND ref = p_ref) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;
  b := public.credit_row(p_user_id);
  IF p_mode = 'topup' AND b.plan_period_end IS NOT NULL AND b.plan_period_end > now() THEN
    added := GREATEST(p_allowance - b.plan_allowance, 0);
    UPDATE public.credit_balances SET plan_credits = plan_credits + added, plan_allowance = GREATEST(plan_allowance, p_allowance),
      plan_period_end = GREATEST(plan_period_end, p_period_end), updated_at = now() WHERE user_id = p_user_id;
  ELSE
    added := p_allowance;
    UPDATE public.credit_balances SET plan_credits = p_allowance, plan_allowance = p_allowance,
      plan_period_end = p_period_end, trial_credits = 0,
      trial_ends_at = CASE WHEN trial_ends_at > now() THEN now() ELSE trial_ends_at END,
      updated_at = now() WHERE user_id = p_user_id;
  END IF;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'grant_plan', added, jsonb_build_object('plan', added), p_ref);
  RETURN jsonb_build_object('ok', true, 'added', added);
END;
$$;

-- 6. Spending: the trial no longer unlocks every tool, and the locked messages name the trial.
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

REVOKE ALL ON FUNCTION public.grant_trial_credits(uuid, timestamptz, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.had_plan_trial(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_trial_credits(uuid, timestamptz, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.had_plan_trial(uuid) TO service_role;
