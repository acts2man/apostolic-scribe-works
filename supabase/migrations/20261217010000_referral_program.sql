-- Referral program, phase 1 (owner, 2026-12-16; plan: https://claude.ai/artifact/QFKhg95oeNEamHx4L1T3HE).
--
-- Every member can refer. When someone they referred pays for a plan, the referrer earns on every
-- paid invoice for as long as that person stays subscribed: 15% in cash, or 30% of the payment as
-- credits (3 credits per dollar). The person invited gets 50 bonus credits with their first paid
-- month. Credits are granted at once; cash is held 30 days, then payable (payouts are phase 2).
--
-- Money moves only from the server: stripe-webhook / _shared/referrals.ts writes commissions with
-- the service role. Members read their own program through my_referrals(); they never read the
-- referral tables directly (those carry the other person's account and Stripe ids).
--
-- Rates and rules are rows in credit_settings, so they change without a deploy.

-- ── settings ────────────────────────────────────────────────────────────────
INSERT INTO public.credit_settings (key, value) VALUES
  ('referral_enabled', 1),
  ('referral_cash_rate_pct', 15),
  ('referral_credit_rate_pct', 30),
  ('referral_hold_days', 30),
  ('referral_min_payout_cents', 5000),
  ('referral_window_days', 60),
  ('referral_gift_credits', 50)
ON CONFLICT (key) DO NOTHING;

-- ── tables ──────────────────────────────────────────────────────────────────
-- A member who has joined the program (opened Refer & earn and accepted its terms).
CREATE TABLE IF NOT EXISTS public.referral_affiliates (
  user_id                uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  code                   text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{4,16}$'),
  reward                 text NOT NULL DEFAULT 'credits' CHECK (reward IN ('cash', 'credits')),
  show_name              boolean NOT NULL DEFAULT true,
  status                 text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'banned')),
  custom_cash_rate_pct   integer CHECK (custom_cash_rate_pct BETWEEN 0 AND 50),
  custom_credit_rate_pct integer CHECK (custom_credit_rate_pct BETWEEN 0 AND 100),
  stripe_account_id      text,
  payouts_ready          boolean NOT NULL DEFAULT false,
  admin_note             text,
  terms_accepted_at      timestamptz NOT NULL DEFAULT now(),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

-- One row per invited member. user_id is the REFERRER (the owner of the row, as every other
-- user-owned table); referred_user_id stays empty until the invited person's account exists
-- (checkout comes before the account).
CREATE TABLE IF NOT EXISTS public.referrals (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code                   text NOT NULL,
  referred_user_id       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  referred_email         text,
  stripe_customer_id     text,
  stripe_subscription_id text,
  source                 text NOT NULL DEFAULT 'link' CHECK (source IN ('link', 'code', 'signup')),
  status                 text NOT NULL DEFAULT 'signed_up'
                           CHECK (status IN ('signed_up', 'trialing', 'active', 'ended', 'review', 'rejected')),
  reject_reason          text,
  gift_granted_at        timestamptz,
  first_paid_at          timestamptz,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  CHECK (referred_user_id IS NULL OR referred_user_id <> user_id)
);
-- Each member is referred by one person at most.
CREATE UNIQUE INDEX IF NOT EXISTS referrals_one_per_member   ON public.referrals (referred_user_id) WHERE referred_user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS referrals_one_per_customer ON public.referrals (stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS referrals_referrer_idx ON public.referrals (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS referrals_subscription_idx ON public.referrals (stripe_subscription_id);

-- One row per paid invoice of a referred member. user_id is the referrer.
CREATE TABLE IF NOT EXISTS public.referral_commissions (
  id                bigserial PRIMARY KEY,
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_id       uuid NOT NULL REFERENCES public.referrals(id) ON DELETE CASCADE,
  stripe_invoice_id text NOT NULL UNIQUE,
  base_cents        integer NOT NULL,                 -- what the member paid, before tax
  rate_pct          integer NOT NULL,
  reward            text NOT NULL CHECK (reward IN ('cash', 'credits')),
  cash_cents        integer NOT NULL DEFAULT 0,
  credits           integer NOT NULL DEFAULT 0,
  status            text NOT NULL CHECK (status IN ('held', 'payable', 'paid', 'credited', 'reversed', 'void')),
  available_at      timestamptz,                      -- cash: when the hold ends
  payout_id         bigint,
  credit_ledger_id  bigint,
  reversed_at       timestamptz,
  reverse_reason    text,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS referral_commissions_referrer_idx ON public.referral_commissions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS referral_commissions_referral_idx ON public.referral_commissions (referral_id);

-- Monthly cash transfers (phase 2 fills these).
CREATE TABLE IF NOT EXISTS public.referral_payouts (
  id                 bigserial PRIMARY KEY,
  user_id            uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_cents       integer NOT NULL CHECK (amount_cents > 0),
  stripe_transfer_id text,
  status             text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  period             text,
  created_at         timestamptz NOT NULL DEFAULT now()
);

-- Link visits: a count per code per day. No addresses or devices are stored.
CREATE TABLE IF NOT EXISTS public.referral_clicks (
  code   text NOT NULL,
  day    date NOT NULL DEFAULT current_date,
  clicks integer NOT NULL DEFAULT 0,
  PRIMARY KEY (code, day)
);

-- ── RLS: nobody reads or writes these directly except the service role ─────
-- Members use my_referrals(); admins use the admin_referral_* functions.
ALTER TABLE public.referral_affiliates  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_payouts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_clicks      ENABLE ROW LEVEL SECURITY;

-- View As: these hold money, so they are never editable while an admin views a member
-- (the same restrictive policies the View As migration gives every read-only table).
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['referral_affiliates', 'referrals', 'referral_commissions', 'referral_payouts'] LOOP
    EXECUTE format('drop policy if exists "View As: only the viewed member" on public.%I', t);
    EXECUTE format($p$create policy "View As: only the viewed member" on public.%I
      as restrictive for all to authenticated
      using (not (select public.view_as_requested()) or user_id = (select public.view_as_target()))
      with check (not (select public.view_as_requested()))$p$, t);
    EXECUTE format('drop policy if exists "View As: deletes only the viewed member" on public.%I', t);
    EXECUTE format($p$create policy "View As: deletes only the viewed member" on public.%I
      as restrictive for delete to authenticated
      using (not (select public.view_as_requested()))$p$, t);
  END LOOP;
  EXECUTE 'drop policy if exists "View As: only the viewed member" on public.referral_clicks';
  EXECUTE $p$create policy "View As: only the viewed member" on public.referral_clicks
    as restrictive for all to authenticated using (true) with check (not (select public.view_as_requested()))$p$;
END $$;

-- ── credit ledger: referral grants and take-backs ───────────────────────────
ALTER TABLE public.credit_ledger DROP CONSTRAINT IF EXISTS credit_ledger_kind_check;
ALTER TABLE public.credit_ledger ADD CONSTRAINT credit_ledger_kind_check
  CHECK (kind IN ('spend', 'refund', 'grant_trial', 'grant_plan', 'grant_pack', 'adjust', 'grant_referral', 'referral_reversal'));
DROP INDEX IF EXISTS public.credit_ledger_grant_once;
CREATE UNIQUE INDEX credit_ledger_grant_once ON public.credit_ledger (kind, ref)
  WHERE kind IN ('grant_pack', 'grant_plan', 'grant_referral', 'referral_reversal') AND ref IS NOT NULL;

-- Referral credits go into the pack bucket: they last pack_months (12) and survive the monthly
-- plan reset. Idempotent per ref ('ref:<invoice>' for a reward, 'gift:<referral>' for the gift).
CREATE OR REPLACE FUNCTION public.grant_referral_credits(p_user_id uuid, p_credits integer, p_ref text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE months integer; lid bigint;
BEGIN
  IF p_credits IS NULL OR p_credits <= 0 THEN RETURN NULL; END IF;
  SELECT id INTO lid FROM public.credit_ledger WHERE kind = 'grant_referral' AND ref = p_ref;
  IF lid IS NOT NULL THEN RETURN lid; END IF;
  SELECT value INTO months FROM public.credit_settings WHERE key = 'pack_months';
  PERFORM public.credit_row(p_user_id);
  UPDATE public.credit_balances SET
    pack_credits = CASE WHEN pack_expires_at IS NOT NULL AND pack_expires_at <= now() THEN 0 ELSE pack_credits END + p_credits,
    pack_expires_at = GREATEST(COALESCE(pack_expires_at, now()), now() + make_interval(months => COALESCE(months, 12))),
    updated_at = now()
  WHERE user_id = p_user_id;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'grant_referral', p_credits, jsonb_build_object('pack', p_credits), p_ref)
  RETURNING id INTO lid;
  RETURN lid;
END;
$$;

-- Takes back up to p_credits of what is left in the pack bucket (a chargeback). Never below zero.
CREATE OR REPLACE FUNCTION public.take_back_referral_credits(p_user_id uuid, p_credits integer, p_ref text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.credit_balances; n integer;
BEGIN
  IF p_credits IS NULL OR p_credits <= 0 THEN RETURN 0; END IF;
  IF EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'referral_reversal' AND ref = p_ref) THEN RETURN 0; END IF;
  b := public.credit_row(p_user_id);
  n := LEAST(p_credits, GREATEST(COALESCE(b.pack_credits, 0), 0));
  UPDATE public.credit_balances SET pack_credits = pack_credits - n, updated_at = now() WHERE user_id = p_user_id;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'referral_reversal', -n, jsonb_build_object('pack', -n), p_ref);
  RETURN n;
END;
$$;

-- ── helpers ─────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.referral_setting(p_key text, p_default integer)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT value::integer FROM public.credit_settings WHERE key = p_key), p_default);
$$;

-- "Pastor Johnson": the title and last name, else the first name.
CREATE OR REPLACE FUNCTION public.referral_display_name(p_user_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NULLIF(trim(CASE
    WHEN coalesce(trim(p.ministerial_title), '') <> '' AND coalesce(trim(p.display_name), '') <> ''
      THEN trim(p.ministerial_title) || ' ' || regexp_replace(trim(p.display_name), '^.*\s', '')
    ELSE split_part(trim(coalesce(p.display_name, '')), ' ', 1)
  END), '')
  FROM public.profiles p WHERE p.user_id = p_user_id LIMIT 1;
$$;

-- First name only, for the referrer's list of the people they invited.
CREATE OR REPLACE FUNCTION public.referral_first_name(p_user_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NULLIF(split_part(trim(coalesce(p.display_name, '')), ' ', 1), '')
  FROM public.profiles p WHERE p.user_id = p_user_id LIMIT 1;
$$;

-- ── public: a referral link was opened ──────────────────────────────────────
-- Anyone may call it (the link is opened signed out). Returns who invited them, if the code is
-- live, and counts the visit when p_count.
CREATE OR REPLACE FUNCTION public.referral_lookup(p_code text, p_count boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
    'gift_credits', public.referral_setting('referral_gift_credits', 50),
    'window_days', public.referral_setting('referral_window_days', 60));
END;
$$;

-- ── member: join, settings, attach, summary ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.referral_join()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); base text; c text; tries integer := 0;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING errcode = '42501'; END IF;
  IF public.view_as_requested() THEN RAISE EXCEPTION 'view only' USING errcode = '42501'; END IF;
  IF public.referral_setting('referral_enabled', 0) = 0 THEN RAISE EXCEPTION 'The referral program is not open yet.'; END IF;
  IF EXISTS (SELECT 1 FROM public.referral_affiliates WHERE user_id = uid) THEN RETURN public.my_referrals(); END IF;
  base := upper(regexp_replace(coalesce(
    (SELECT regexp_replace(trim(display_name), '^.*\s', '') FROM public.profiles WHERE user_id = uid LIMIT 1), ''), '[^A-Za-z]', '', 'g'));
  base := left(CASE WHEN length(base) >= 2 THEN base ELSE 'FRIEND' END, 10);
  LOOP
    tries := tries + 1;
    c := base || (10 + floor(random() * (CASE WHEN tries < 20 THEN 90 ELSE 9990 END)))::integer::text;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.referral_affiliates WHERE code = c);
    IF tries > 60 THEN RAISE EXCEPTION 'could not make a code'; END IF;
  END LOOP;
  INSERT INTO public.referral_affiliates (user_id, code) VALUES (uid, c);
  RETURN public.my_referrals();
END;
$$;

CREATE OR REPLACE FUNCTION public.referral_settings_update(p_reward text DEFAULT NULL, p_show_name boolean DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING errcode = '42501'; END IF;
  IF public.view_as_requested() THEN RAISE EXCEPTION 'view only' USING errcode = '42501'; END IF;
  IF p_reward IS NOT NULL AND p_reward NOT IN ('cash', 'credits') THEN RAISE EXCEPTION 'bad reward'; END IF;
  UPDATE public.referral_affiliates SET
    reward = COALESCE(p_reward, reward), show_name = COALESCE(p_show_name, show_name), updated_at = now()
  WHERE user_id = uid;
  RETURN public.my_referrals();
END;
$$;

-- A signed-in member who arrived through a referral link (or typed a code). Ties them to the
-- referrer unless they already have one, have already paid for a plan, or it is themselves.
CREATE OR REPLACE FUNCTION public.referral_attach(p_code text, p_source text DEFAULT 'link')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE uid uuid := auth.uid(); a public.referral_affiliates; c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
        me_email text; ref_email text; ref_customer text; my_customer text;
BEGIN
  IF uid IS NULL OR public.view_as_requested() THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed'); END IF;
  IF public.referral_setting('referral_enabled', 0) = 0 THEN RETURN jsonb_build_object('ok', false, 'reason', 'closed'); END IF;
  SELECT * INTO a FROM public.referral_affiliates WHERE code = c AND status = 'active';
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'bad_code'); END IF;
  IF a.user_id = uid THEN RETURN jsonb_build_object('ok', false, 'reason', 'self'); END IF;
  IF public.credit_is_exempt(uid) THEN RETURN jsonb_build_object('ok', false, 'reason', 'staff'); END IF;
  IF EXISTS (SELECT 1 FROM public.referrals WHERE referred_user_id = uid) THEN RETURN jsonb_build_object('ok', false, 'reason', 'already'); END IF;
  -- Already a paying (or trialing) member: the referral did not bring them.
  SELECT stripe_customer_id INTO my_customer FROM public.subscriptions WHERE user_id = uid;
  IF EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = uid AND stripe_subscription_id IS NOT NULL) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'already_paying');
  END IF;
  SELECT lower(email) INTO me_email FROM auth.users WHERE id = uid;
  SELECT lower(email) INTO ref_email FROM auth.users WHERE id = a.user_id;
  SELECT stripe_customer_id INTO ref_customer FROM public.subscriptions WHERE user_id = a.user_id;
  IF me_email = ref_email OR (my_customer IS NOT NULL AND my_customer = ref_customer) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'self');
  END IF;
  INSERT INTO public.referrals (user_id, code, referred_user_id, referred_email, stripe_customer_id, source, status)
  VALUES (a.user_id, c, uid, me_email, my_customer,
          CASE WHEN p_source IN ('link', 'code', 'signup') THEN p_source ELSE 'link' END, 'signed_up')
  ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('ok', true, 'name', CASE WHEN a.show_name THEN public.referral_display_name(a.user_id) END);
END;
$$;

-- Everything the Refer & earn page shows, for the signed-in member (or the member an admin views).
CREATE OR REPLACE FUNCTION public.my_referrals()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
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
    'gift_credits', public.referral_setting('referral_gift_credits', 50),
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
$$;

-- Held cash becomes payable once its hold ends. Called by my_referrals readers and the admin page;
-- cheap and idempotent.
CREATE OR REPLACE FUNCTION public.referral_release_held()
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH u AS (
    UPDATE public.referral_commissions c SET status = 'payable'
     WHERE c.status = 'held' AND c.available_at <= now()
       AND NOT EXISTS (SELECT 1 FROM public.referrals r WHERE r.id = c.referral_id AND r.status = 'review')
    RETURNING 1)
  SELECT count(*)::integer FROM u;
$$;

-- ── admin ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_referral_overview()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  IF NOT public.credit_is_exempt(auth.uid()) OR public.view_as_requested() THEN RAISE EXCEPTION 'admins only' USING errcode = '42501'; END IF;
  PERFORM public.referral_release_held();
  RETURN jsonb_build_object(
    'settings', (SELECT jsonb_object_agg(key, value) FROM public.credit_settings WHERE key LIKE 'referral\_%'),
    'totals', jsonb_build_object(
      'affiliates', (SELECT count(*) FROM public.referral_affiliates),
      'referred', (SELECT count(*) FROM public.referrals WHERE status <> 'rejected'),
      'paying', (SELECT count(*) FROM public.referrals WHERE status IN ('active', 'review')),
      'review', (SELECT count(*) FROM public.referrals WHERE status = 'review'),
      'cash_held_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE status = 'held'), 0),
      'cash_payable_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE status = 'payable'), 0),
      'cash_paid_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE status = 'paid'), 0),
      'credits_granted', COALESCE((SELECT sum(credits) FROM public.referral_commissions WHERE status = 'credited'), 0),
      'gift_credits', COALESCE((SELECT sum(delta) FROM public.credit_ledger WHERE kind = 'grant_referral' AND ref LIKE 'gift:%'), 0),
      'month_cash_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions
                                     WHERE status IN ('held', 'payable', 'paid') AND created_at >= date_trunc('month', now())), 0),
      'month_credits', COALESCE((SELECT sum(credits) FROM public.referral_commissions
                                  WHERE status = 'credited' AND created_at >= date_trunc('month', now())), 0)),
    'affiliates', COALESCE((SELECT jsonb_agg(x ORDER BY (x->>'paying')::int DESC, x->>'joined_at' DESC) FROM (
        SELECT jsonb_build_object(
          'user_id', a.user_id, 'email', u.email, 'name', public.referral_display_name(a.user_id),
          'code', a.code, 'reward', a.reward, 'status', a.status, 'joined_at', a.created_at,
          'custom_cash_rate_pct', a.custom_cash_rate_pct, 'custom_credit_rate_pct', a.custom_credit_rate_pct,
          'payouts_ready', a.payouts_ready,
          'clicks', COALESCE((SELECT sum(clicks) FROM public.referral_clicks k WHERE k.code = a.code), 0),
          'referred', (SELECT count(*) FROM public.referrals r WHERE r.user_id = a.user_id AND r.status <> 'rejected'),
          'paying', (SELECT count(*) FROM public.referrals r WHERE r.user_id = a.user_id AND r.status IN ('active', 'review')),
          'cash_owed_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions c WHERE c.user_id = a.user_id AND c.status IN ('held', 'payable')), 0),
          'cash_payable_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions c WHERE c.user_id = a.user_id AND c.status = 'payable'), 0),
          'credits_earned', COALESCE((SELECT sum(credits) FROM public.referral_commissions c WHERE c.user_id = a.user_id AND c.status = 'credited'), 0)) AS x
        FROM public.referral_affiliates a JOIN auth.users u ON u.id = a.user_id) q), '[]'::jsonb),
    'referrals', COALESCE((SELECT jsonb_agg(x ORDER BY x->>'created_at' DESC) FROM (
        SELECT jsonb_build_object(
          'id', r.id, 'referrer_id', r.user_id, 'referrer_code', r.code,
          'referrer_email', (SELECT email FROM auth.users WHERE id = r.user_id),
          'member_id', r.referred_user_id, 'member_email', COALESCE((SELECT email FROM auth.users WHERE id = r.referred_user_id), r.referred_email),
          'plan', (SELECT plan FROM public.subscriptions WHERE user_id = r.referred_user_id),
          'status', r.status, 'reject_reason', r.reject_reason, 'source', r.source,
          'created_at', r.created_at, 'first_paid_at', r.first_paid_at,
          'earned_cash_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions c WHERE c.referral_id = r.id AND c.status NOT IN ('reversed', 'void')), 0),
          'earned_credits', COALESCE((SELECT sum(credits) FROM public.referral_commissions c WHERE c.referral_id = r.id AND c.status = 'credited'), 0)) AS x
        FROM public.referrals r ORDER BY r.created_at DESC LIMIT 500) q), '[]'::jsonb));
END;
$$;

-- Admin actions: program settings, a referrer's status or rate, and reviewing a flagged referral.
--   set_setting {key, value}           one of the referral_* settings
--   affiliate   {user_id, status?, cash_rate?, credit_rate?, clear_rates?}
--   approve     {referral_id}          a flagged referral counts (held credit rewards are granted by the server on the next invoice)
--   reject      {referral_id, reason}  nothing further is earned; unpaid commissions are voided
CREATE OR REPLACE FUNCTION public.admin_referral_action(p_action text, p_args jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k text; v integer;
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
    WHERE id = (p_args->>'referral_id')::uuid AND status = 'review';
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
$$;

-- ── grants ──────────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.grant_referral_credits(uuid, integer, text)     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.take_back_referral_credits(uuid, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.referral_release_held()                         FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.referral_setting(text, integer)                 FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.referral_display_name(uuid)                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.referral_first_name(uuid)                       FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_referral_credits(uuid, integer, text), public.take_back_referral_credits(uuid, integer, text),
  public.referral_release_held() TO service_role;

REVOKE ALL ON FUNCTION public.referral_lookup(text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.referral_lookup(text, boolean) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.referral_join(), public.referral_settings_update(text, boolean), public.referral_attach(text, text),
  public.my_referrals(), public.admin_referral_overview(), public.admin_referral_action(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.referral_join(), public.referral_settings_update(text, boolean), public.referral_attach(text, text),
  public.my_referrals(), public.admin_referral_overview(), public.admin_referral_action(text, jsonb) TO authenticated;
