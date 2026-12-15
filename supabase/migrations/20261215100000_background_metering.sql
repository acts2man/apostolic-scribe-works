-- Background AI work goes through the same gate as everything else (2026-12-15).
--
-- voice-feedback, adaptive-profile and correction-ingestion (the Message Builder
-- learning from a minister's edits), victory-profile-builder (Michael's picture of
-- the member) and generate-embedding (search vectors) were open to any signed-in
-- member, on any plan, with no limit. They are small calls the app makes on the
-- member's behalf, so they cost 0 credits — charging would make the system stop
-- learning silently when a balance runs out — but they now need the plan they
-- belong to and count toward the rate limit, like every metered tool.

INSERT INTO public.credit_prices (feature, grp, credits, label) VALUES
  ('sermon_learning',  'sermon',  0, 'Learning from your edits'),
  ('victory_learning', 'victory', 0, 'Michael learning about you'),
  ('embedding',        'any',     0, 'Search index')
ON CONFLICT (feature) DO UPDATE SET grp = EXCLUDED.grp, credits = EXCLUDED.credits, label = EXCLUDED.label;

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
