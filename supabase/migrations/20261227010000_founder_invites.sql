-- Founding testers (owner, 2026-12-27): a handful of invited people get one plan free for 30
-- days, with no card and no public checkout, in return for a short video testimonial. Once an
-- admin ticks "video received", their account can start a paid plan at half price for life.
--
-- Each person has a private single-use link, /founder/<code>. The free month is an ordinary
-- plan row with no Stripe subscription and one month of the plan's normal credits; an hourly
-- job returns it to Free when the 30 days end, unless they have subscribed by then.

CREATE TABLE IF NOT EXISTS public.founder_invites (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code              text NOT NULL UNIQUE DEFAULT left(replace(gen_random_uuid()::text, '-', ''), 16),
  name              text,
  plan              text NOT NULL CHECK (plan IN ('believer', 'minister')),
  victory           boolean NOT NULL DEFAULT true,
  free_days         integer NOT NULL DEFAULT 30 CHECK (free_days BETWEEN 1 AND 39),
  closed_at         timestamptz,
  redeemed_at       timestamptz,
  redeemed_by       uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  free_until        timestamptz,
  ended_at          timestamptz,
  video_received_at timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  created_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
COMMENT ON TABLE public.founder_invites IS
  'Founding tester invites. RLS on with no policy: read only through my_founder / admin_founder_invites and the service role.';
-- free_days stays under 40: grant_plan_credits treats a longer period as yearly billing.
ALTER TABLE public.founder_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.founder_invites FROM anon, authenticated;

-- Use an invite for an account. One transaction with the invite row locked, so a link works once.
CREATE OR REPLACE FUNCTION public.redeem_founder_invite(p_code text, p_user uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.founder_invites; s public.subscriptions; allowance integer; ends timestamptz;
BEGIN
  SELECT * INTO i FROM public.founder_invites WHERE code = p_code FOR UPDATE;
  IF NOT FOUND OR i.closed_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'bad_invite'); END IF;
  IF i.redeemed_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'used'); END IF;
  IF EXISTS (SELECT 1 FROM public.founder_invites WHERE redeemed_by = p_user) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'already_founder');
  END IF;
  -- Someone who already has a plan (paid, exempt, own-key or staff) keeps it: the free month
  -- would end by moving them to Free.
  SELECT * INTO s FROM public.subscriptions WHERE user_id = p_user FOR UPDATE;
  IF COALESCE(s.plan, 'free') <> 'free' OR s.stripe_subscription_id IS NOT NULL OR public.credit_is_exempt(p_user)
     OR EXISTS (SELECT 1 FROM public.credit_balances WHERE user_id = p_user AND unlimited) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'has_plan');
  END IF;

  ends := now() + make_interval(days => i.free_days);
  SELECT monthly_credits INTO allowance FROM public.plan_catalog WHERE plan = i.plan;
  IF i.victory THEN
    allowance := allowance + COALESCE((SELECT value FROM public.credit_settings WHERE key = 'victory_addon_credits'), 0);
  END IF;
  INSERT INTO public.subscriptions (user_id, plan, victory_addon, current_period_start, current_period_end)
    VALUES (p_user, i.plan, i.victory, now(), ends)
    ON CONFLICT (user_id) DO UPDATE SET plan = excluded.plan, victory_addon = excluded.victory_addon,
      billing_interval = 'month', current_period_start = excluded.current_period_start,
      current_period_end = excluded.current_period_end, updated_at = now();
  PERFORM public.grant_plan_credits(p_user, allowance, ends, 'reset', 'founder:' || i.id, now());
  UPDATE public.founder_invites SET redeemed_at = now(), redeemed_by = p_user, free_until = ends WHERE id = i.id;
  RETURN jsonb_build_object('ok', true, 'plan', i.plan, 'victory', i.victory, 'free_until', ends);
END $$;

-- The 30 days are over: back to Free, unless a subscription (or an exemption) now holds the plan.
CREATE OR REPLACE FUNCTION public.end_founder_access()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE i public.founder_invites; n integer := 0;
BEGIN
  FOR i IN SELECT * FROM public.founder_invites
            WHERE redeemed_by IS NOT NULL AND ended_at IS NULL AND free_until <= now() FOR UPDATE SKIP LOCKED LOOP
    IF NOT EXISTS (SELECT 1 FROM public.credit_balances WHERE user_id = i.redeemed_by AND unlimited) THEN
      UPDATE public.subscriptions SET plan = 'free', victory_addon = false, current_period_start = NULL,
             current_period_end = NULL, updated_at = now()
       WHERE user_id = i.redeemed_by AND stripe_subscription_id IS NULL;
      IF FOUND THEN PERFORM public.end_plan_credits(i.redeemed_by); n := n + 1; END IF;
    END IF;
    UPDATE public.founder_invites SET ended_at = now() WHERE id = i.id;
  END LOOP;
  RETURN n;
END $$;

-- What the signed-in member sees about their own founder offer; null for everyone else.
CREATE OR REPLACE FUNCTION public.my_founder()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('plan', i.plan, 'victory', i.victory, 'free_until', i.free_until,
           'free', i.ended_at IS NULL AND i.free_until > now(),
           'video', i.video_received_at IS NOT NULL,
           'subscribed', s.stripe_subscription_id IS NOT NULL)
    FROM public.founder_invites i LEFT JOIN public.subscriptions s ON s.user_id = i.redeemed_by
   WHERE i.redeemed_by = public.effective_uid();
$$;

-- ── Admin ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public._founder_admin_only()
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'owner')) OR public.view_as_requested() THEN
    RAISE EXCEPTION 'admins only' USING errcode = '42501';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_founder_invites()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._founder_admin_only();
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', i.id, 'code', i.code, 'name', i.name, 'plan', i.plan, 'victory', i.victory, 'free_days', i.free_days,
      'redeemed_at', i.redeemed_at, 'user_id', i.redeemed_by, 'email', u.email, 'member_name', p.display_name,
      'last_sign_in_at', u.last_sign_in_at, 'free_until', i.free_until, 'video_received_at', i.video_received_at,
      'status', CASE WHEN i.closed_at IS NOT NULL THEN 'closed'
                     WHEN i.redeemed_at IS NULL THEN 'ready'
                     WHEN i.redeemed_by IS NULL THEN 'deleted'
                     WHEN s.stripe_subscription_id IS NOT NULL THEN 'subscribed'
                     WHEN i.ended_at IS NULL AND i.free_until > now() THEN 'free'
                     ELSE 'ended' END)
      ORDER BY i.created_at, i.plan DESC, i.id)
    FROM public.founder_invites i
    LEFT JOIN auth.users u ON u.id = i.redeemed_by
    LEFT JOIN public.profiles p ON p.user_id = i.redeemed_by
    LEFT JOIN public.subscriptions s ON s.user_id = i.redeemed_by), '[]'::jsonb);
END $$;

-- A new invite (p_id null), or a change to one nobody has used yet.
CREATE OR REPLACE FUNCTION public.admin_save_founder_invite(p_id uuid, p_name text, p_plan text, p_victory boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r uuid;
BEGIN
  PERFORM public._founder_admin_only();
  IF p_id IS NULL THEN
    INSERT INTO public.founder_invites (name, plan, victory, created_by)
      VALUES (nullif(left(btrim(p_name), 120), ''), p_plan, p_victory, auth.uid()) RETURNING id INTO r;
  ELSE
    UPDATE public.founder_invites SET name = nullif(left(btrim(p_name), 120), ''), plan = p_plan, victory = p_victory
     WHERE id = p_id AND redeemed_at IS NULL RETURNING id INTO r;
    IF r IS NULL THEN RAISE EXCEPTION 'That invite has already been used, so it can no longer be changed.'; END IF;
  END IF;
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.admin_founder_action(p_id uuid, p_action text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._founder_admin_only();
  IF p_action = 'video_received' THEN
    UPDATE public.founder_invites SET video_received_at = now() WHERE id = p_id AND redeemed_at IS NOT NULL;
  ELSIF p_action = 'video_undo' THEN
    UPDATE public.founder_invites SET video_received_at = NULL WHERE id = p_id;
  ELSIF p_action = 'close' THEN
    UPDATE public.founder_invites SET closed_at = now() WHERE id = p_id AND redeemed_at IS NULL;
  ELSIF p_action = 'reopen' THEN
    UPDATE public.founder_invites SET closed_at = NULL WHERE id = p_id;
  ELSE RAISE EXCEPTION 'unknown action';
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'That can''t be done to this invite.'; END IF;
END $$;

REVOKE ALL ON FUNCTION public.redeem_founder_invite(text, uuid), public.end_founder_access(), public._founder_admin_only() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_founder_invite(text, uuid), public.end_founder_access() TO service_role;
REVOKE ALL ON FUNCTION public.my_founder(), public.admin_founder_invites(), public.admin_save_founder_invite(uuid, text, text, boolean),
  public.admin_founder_action(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_founder(), public.admin_founder_invites(), public.admin_save_founder_invite(uuid, text, text, boolean),
  public.admin_founder_action(uuid, text) TO authenticated;

SELECT cron.schedule('end-founder-access', '7 * * * *', 'select public.end_founder_access()');

-- The first six: three ministers and three believers, each with Walk in Victory.
INSERT INTO public.founder_invites (plan, victory)
SELECT p, true FROM unnest(ARRAY['minister','minister','minister','believer','believer','believer']) p
WHERE NOT EXISTS (SELECT 1 FROM public.founder_invites);
