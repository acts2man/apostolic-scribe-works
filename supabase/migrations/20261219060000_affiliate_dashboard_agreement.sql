-- Affiliate dashboard + affiliate agreement (owner, 2026-12-19).
--
-- Builds on the referral program (20261217010000). What this adds:
--   * A signed affiliate agreement. Joining now needs the member's typed legal name, a statement
--     that they are 18 or older, their country, and the agreement version shown to them. Every
--     signature is kept in referral_agreement_acceptances (name, version, time, IP, browser).
--     A link is only live while its owner has signed an agreement (any version); payouts need
--     the CURRENT version, so raising referral_agreement_version asks everyone to sign again.
--   * Affiliates do not need a paid plan. A Free member who joins starts on cash (credits only
--     work in a paid plan's tools); members outside the US earn credits only (cash is US-only).
--   * Traffic by channel: a link may carry ?via=<channel> (facebook, email, bulletin…), counted
--     per day in referral_click_channels and kept on the referral, so the dashboard shows which
--     channel brings visits, sign-ups and paying members. Still no addresses or devices stored.
--   * my_affiliate_dashboard(): everything the dashboard shows (year to date, lifetime, 12-month
--     and 90-day series, channels, the payout schedule, payout history, tax-form status).
--   * Payout settings: referral_payout_day (15), referral_payouts_enabled (0 = off until the
--     owner turns on Stripe Connect), referral_tax_form_cents (200000 = $2,000, the 1099-NEC
--     threshold from tax year 2026). Stripe Connect Express collects bank and tax (W-9) details;
--     we never store a tax ID or bank number.

INSERT INTO public.credit_settings (key, value) VALUES
  ('referral_agreement_version', 1),
  ('referral_payout_day', 15),
  ('referral_payouts_enabled', 0),
  ('referral_tax_form_cents', 200000)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.referral_affiliates
  ADD COLUMN IF NOT EXISTS agreement_version  integer,
  ADD COLUMN IF NOT EXISTS legal_name         text,
  ADD COLUMN IF NOT EXISTS country            text NOT NULL DEFAULT 'US',
  ADD COLUMN IF NOT EXISTS payouts_status     text,
  ADD COLUMN IF NOT EXISTS payouts_checked_at timestamptz;
ALTER TABLE public.referral_affiliates DROP CONSTRAINT IF EXISTS referral_affiliates_country_check;
ALTER TABLE public.referral_affiliates ADD CONSTRAINT referral_affiliates_country_check CHECK (country ~ '^[A-Z]{2}$');

ALTER TABLE public.referrals ADD COLUMN IF NOT EXISTS channel text;

-- Every signature of the agreement. Kept as evidence of what was agreed and when.
CREATE TABLE IF NOT EXISTS public.referral_agreement_acceptances (
  id          bigserial PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version     integer NOT NULL,
  signed_name text NOT NULL,
  country     text,
  ip          text,
  user_agent  text,
  accepted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS referral_agreement_acceptances_user_idx ON public.referral_agreement_acceptances (user_id, accepted_at DESC);

-- Link visits per code, day and channel (?via=). A count only.
CREATE TABLE IF NOT EXISTS public.referral_click_channels (
  code    text NOT NULL,
  day     date NOT NULL DEFAULT current_date,
  channel text NOT NULL CHECK (channel ~ '^[a-z0-9_-]{1,24}$'),
  clicks  integer NOT NULL DEFAULT 0,
  PRIMARY KEY (code, day, channel)
);

ALTER TABLE public.referral_agreement_acceptances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_click_channels        ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  EXECUTE 'drop policy if exists "View As: only the viewed member" on public.referral_agreement_acceptances';
  EXECUTE $p$create policy "View As: only the viewed member" on public.referral_agreement_acceptances
    as restrictive for all to authenticated
    using (not (select public.view_as_requested()) or user_id = (select public.view_as_target()))
    with check (not (select public.view_as_requested()))$p$;
  EXECUTE 'drop policy if exists "View As: deletes only the viewed member" on public.referral_agreement_acceptances';
  EXECUTE $p$create policy "View As: deletes only the viewed member" on public.referral_agreement_acceptances
    as restrictive for delete to authenticated using (not (select public.view_as_requested()))$p$;
  EXECUTE 'drop policy if exists "View As: only the viewed member" on public.referral_click_channels';
  EXECUTE $p$create policy "View As: only the viewed member" on public.referral_click_channels
    as restrictive for all to authenticated using (true) with check (not (select public.view_as_requested()))$p$;
END $$;

-- ── helpers ─────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.referral_channel(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT NULLIF(left(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9_-]', '', 'g'), 24), '');
$$;

-- The first request header value, as PostgREST passes it.
CREATE OR REPLACE FUNCTION public.referral_request_header(p_name text)
RETURNS text LANGUAGE sql STABLE AS $$
  SELECT NULLIF(left(trim(split_part(coalesce(
    (nullif(current_setting('request.headers', true), '')::json)->>p_name, ''), ',', 1)), 400), '');
$$;

-- The next payout date: the payout day of this month if it is still ahead, else next month's.
CREATE OR REPLACE FUNCTION public.referral_next_payout_date(p_from date DEFAULT current_date)
RETURNS date LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH d AS (SELECT LEAST(GREATEST(public.referral_setting('referral_payout_day', 15), 1), 28) AS n)
  SELECT CASE WHEN p_from < make_date(extract(year FROM p_from)::int, extract(month FROM p_from)::int, d.n)
              THEN make_date(extract(year FROM p_from)::int, extract(month FROM p_from)::int, d.n)
              ELSE (make_date(extract(year FROM p_from)::int, extract(month FROM p_from)::int, d.n) + interval '1 month')::date END
  FROM d;
$$;

-- ── public: a link was opened (now with an optional channel) ────────────────
DROP FUNCTION IF EXISTS public.referral_lookup(text, boolean);
CREATE OR REPLACE FUNCTION public.referral_lookup(p_code text, p_count boolean DEFAULT false, p_channel text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.referral_affiliates; c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
        ch text := public.referral_channel(p_channel);
BEGIN
  IF public.referral_setting('referral_enabled', 0) = 0 OR length(c) < 4 THEN
    RETURN jsonb_build_object('valid', false);
  END IF;
  SELECT * INTO a FROM public.referral_affiliates WHERE code = c AND status = 'active' AND agreement_version IS NOT NULL;
  IF NOT FOUND THEN RETURN jsonb_build_object('valid', false); END IF;
  IF p_count THEN
    INSERT INTO public.referral_clicks (code, day, clicks) VALUES (c, current_date, 1)
    ON CONFLICT (code, day) DO UPDATE SET clicks = public.referral_clicks.clicks + 1;
    IF ch IS NOT NULL THEN
      INSERT INTO public.referral_click_channels (code, day, channel, clicks) VALUES (c, current_date, ch, 1)
      ON CONFLICT (code, day, channel) DO UPDATE SET clicks = public.referral_click_channels.clicks + 1;
    END IF;
  END IF;
  RETURN jsonb_build_object(
    'valid', true, 'code', c, 'channel', ch,
    'name', CASE WHEN a.show_name THEN public.referral_display_name(a.user_id) END,
    'gift_credits', public.referral_setting('referral_gift_credits', 500),
    'window_days', public.referral_setting('referral_window_days', 60));
END;
$$;

-- ── member: join = sign the agreement ───────────────────────────────────────
DROP FUNCTION IF EXISTS public.referral_join();
CREATE OR REPLACE FUNCTION public.referral_join(p_signed_name text, p_version integer, p_country text DEFAULT 'US', p_adult boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); base text; c text; tries integer := 0; nm text := regexp_replace(trim(coalesce(p_signed_name, '')), '\s+', ' ', 'g');
        cc text := upper(coalesce(nullif(trim(p_country), ''), 'US')); paid boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING errcode = '42501'; END IF;
  IF public.view_as_requested() THEN RAISE EXCEPTION 'view only' USING errcode = '42501'; END IF;
  IF public.referral_setting('referral_enabled', 0) = 0 THEN RAISE EXCEPTION 'The affiliate program is not open yet.'; END IF;
  IF p_version IS DISTINCT FROM public.referral_setting('referral_agreement_version', 1) THEN
    RAISE EXCEPTION 'The agreement has changed. Please refresh the page and read the current version.';
  END IF;
  IF length(nm) < 3 OR length(nm) > 120 OR nm !~ '[[:alpha:]].*[[:alpha:]]' THEN
    RAISE EXCEPTION 'Please type your full legal name to sign.';
  END IF;
  IF NOT coalesce(p_adult, false) THEN RAISE EXCEPTION 'Affiliates must be 18 or older.'; END IF;
  IF cc !~ '^[A-Z]{2}$' THEN RAISE EXCEPTION 'Please choose your country.'; END IF;

  INSERT INTO public.referral_agreement_acceptances (user_id, version, signed_name, country, ip, user_agent)
  VALUES (uid, p_version, nm, cc,
          coalesce(public.referral_request_header('x-forwarded-for'), public.referral_request_header('x-real-ip')),
          public.referral_request_header('user-agent'));

  IF EXISTS (SELECT 1 FROM public.referral_affiliates WHERE user_id = uid) THEN
    UPDATE public.referral_affiliates SET agreement_version = p_version, legal_name = nm, country = cc,
      terms_accepted_at = now(),
      reward = CASE WHEN cc <> 'US' THEN 'credits' ELSE reward END, updated_at = now()
    WHERE user_id = uid;
    RETURN public.my_affiliate_dashboard();
  END IF;

  base := upper(regexp_replace(coalesce(
    (SELECT regexp_replace(trim(display_name), '^.*\s', '') FROM public.profiles WHERE user_id = uid LIMIT 1), ''), '[^A-Za-z]', '', 'g'));
  base := left(CASE WHEN length(base) >= 2 THEN base ELSE 'FRIEND' END, 10);
  LOOP
    tries := tries + 1;
    c := base || (10 + floor(random() * (CASE WHEN tries < 20 THEN 90 ELSE 9990 END)))::integer::text;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.referral_affiliates WHERE code = c);
    IF tries > 60 THEN RAISE EXCEPTION 'could not make a code'; END IF;
  END LOOP;
  -- Credits only help a member whose plan has tools to spend them in; cash is US-only.
  paid := EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = uid AND plan IN ('believer', 'minister'));
  INSERT INTO public.referral_affiliates (user_id, code, reward, agreement_version, legal_name, country, terms_accepted_at)
  VALUES (uid, c, CASE WHEN cc <> 'US' OR paid THEN 'credits' ELSE 'cash' END, p_version, nm, cc, now());
  RETURN public.my_affiliate_dashboard();
END;
$$;

CREATE OR REPLACE FUNCTION public.referral_settings_update(p_reward text DEFAULT NULL, p_show_name boolean DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING errcode = '42501'; END IF;
  IF public.view_as_requested() THEN RAISE EXCEPTION 'view only' USING errcode = '42501'; END IF;
  IF p_reward IS NOT NULL AND p_reward NOT IN ('cash', 'credits') THEN RAISE EXCEPTION 'bad reward'; END IF;
  IF p_reward = 'cash' AND EXISTS (SELECT 1 FROM public.referral_affiliates WHERE user_id = uid AND country <> 'US') THEN
    RAISE EXCEPTION 'Cash rewards are paid to US bank accounts only for now. Credits are open everywhere.';
  END IF;
  UPDATE public.referral_affiliates SET
    reward = COALESCE(p_reward, reward), show_name = COALESCE(p_show_name, show_name), updated_at = now()
  WHERE user_id = uid;
  RETURN public.my_affiliate_dashboard();
END;
$$;

-- ── the dashboard ───────────────────────────────────────────────────────────
-- my_referrals() plus everything the affiliate dashboard shows. Reads only the caller's own rows
-- (or the member an admin views). Releases held cash whose hold has ended, so "ready to pay" is
-- current whenever the page opens.
CREATE OR REPLACE FUNCTION public.my_affiliate_dashboard()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := public.effective_uid(); base jsonb; a public.referral_affiliates;
        cur integer := public.referral_setting('referral_agreement_version', 1);
        yr timestamptz := date_trunc('year', now());
        next_pay date := public.referral_next_payout_date(current_date);
        min_cents integer := public.referral_setting('referral_min_payout_cents', 5000);
        payable_now integer; due_next integer; paid_ytd integer; plan text;
BEGIN
  IF uid IS NULL THEN RETURN NULL; END IF;
  IF NOT public.view_as_requested() THEN PERFORM public.referral_release_held(); END IF;
  base := public.my_referrals();
  SELECT s.plan INTO plan FROM public.subscriptions s WHERE s.user_id = uid LIMIT 1;
  base := base || jsonb_build_object(
    'agreement_current_version', cur,
    'my_plan', coalesce(plan, 'free'),
    'payout_rules', jsonb_build_object(
      'enabled', public.referral_setting('referral_payouts_enabled', 0) = 1,
      'day', LEAST(GREATEST(public.referral_setting('referral_payout_day', 15), 1), 28),
      'next_date', next_pay,
      'tax_form_cents', public.referral_setting('referral_tax_form_cents', 200000)));
  SELECT * INTO a FROM public.referral_affiliates WHERE user_id = uid;
  IF NOT FOUND THEN RETURN base; END IF;

  payable_now := COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid AND status = 'payable'), 0);
  due_next := payable_now + COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions
                                       WHERE user_id = uid AND status = 'held' AND available_at::date <= next_pay), 0);
  paid_ytd := COALESCE((SELECT sum(amount_cents) FROM public.referral_payouts WHERE user_id = uid AND status = 'paid' AND created_at >= yr), 0);

  RETURN base || jsonb_build_object(
    'agreement', jsonb_build_object(
      'version', a.agreement_version, 'current_version', cur,
      'needs_signature', a.agreement_version IS DISTINCT FROM cur,
      'legal_name', a.legal_name, 'country', a.country,
      'accepted_at', (SELECT max(accepted_at) FROM public.referral_agreement_acceptances WHERE user_id = uid AND version = a.agreement_version)),
    'payouts_setup', jsonb_build_object('ready', a.payouts_ready, 'status', a.payouts_status, 'has_account', a.stripe_account_id IS NOT NULL),
    'ytd', jsonb_build_object(
      'year', extract(year FROM now())::int,
      'cash_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid AND status IN ('held', 'payable', 'paid') AND created_at >= yr), 0),
      'credits', COALESCE((SELECT sum(credits) FROM public.referral_commissions WHERE user_id = uid AND status = 'credited' AND created_at >= yr), 0),
      'paid_cents', paid_ytd,
      'payments', (SELECT count(*) FROM public.referral_commissions WHERE user_id = uid AND status NOT IN ('reversed', 'void') AND created_at >= yr),
      'reversed_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid AND status IN ('reversed', 'void') AND created_at >= yr), 0)),
    'lifetime', jsonb_build_object(
      'cash_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions WHERE user_id = uid AND status IN ('held', 'payable', 'paid')), 0),
      'credits', COALESCE((SELECT sum(credits) FROM public.referral_commissions WHERE user_id = uid AND status = 'credited'), 0),
      'ended', (SELECT count(*) FROM public.referrals WHERE user_id = uid AND status = 'ended')),
    -- What the people paying now bring in a month, before the rate (a yearly payment counts as a twelfth).
    'monthly_base_cents', COALESCE((
      SELECT sum(CASE WHEN coalesce(s.billing_interval, 'month') = 'year' THEN lc.base_cents / 12.0 ELSE lc.base_cents END)::int
        FROM public.referrals r
        JOIN LATERAL (SELECT c.base_cents FROM public.referral_commissions c WHERE c.referral_id = r.id AND c.status NOT IN ('reversed', 'void')
                       ORDER BY c.created_at DESC LIMIT 1) lc ON true
        LEFT JOIN public.subscriptions s ON s.user_id = r.referred_user_id
       WHERE r.user_id = uid AND r.status = 'active'), 0),
    'monthly', COALESCE((SELECT jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'cash_cents', cash, 'credits', cr, 'new_paying', np, 'cancelled', en) ORDER BY m)
      FROM (SELECT m,
              COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions c WHERE c.user_id = uid AND c.status IN ('held', 'payable', 'paid')
                         AND c.created_at >= m AND c.created_at < m + interval '1 month'), 0) AS cash,
              COALESCE((SELECT sum(credits) FROM public.referral_commissions c WHERE c.user_id = uid AND c.status = 'credited'
                         AND c.created_at >= m AND c.created_at < m + interval '1 month'), 0) AS cr,
              (SELECT count(*) FROM public.referrals r WHERE r.user_id = uid AND r.status <> 'rejected'
                         AND r.first_paid_at >= m AND r.first_paid_at < m + interval '1 month') AS np,
              (SELECT count(*) FROM public.referrals r WHERE r.user_id = uid AND r.status = 'ended'
                         AND r.updated_at >= m AND r.updated_at < m + interval '1 month') AS en
            FROM generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') m) q), '[]'::jsonb),
    'daily', COALESCE((SELECT jsonb_agg(jsonb_build_object('day', d, 'clicks', k, 'signups', su, 'paying', np) ORDER BY d)
      FROM (SELECT d::date AS d,
              COALESCE((SELECT clicks FROM public.referral_clicks WHERE code = a.code AND day = d::date), 0) AS k,
              (SELECT count(*) FROM public.referrals r WHERE r.user_id = uid AND r.status <> 'rejected' AND r.created_at::date = d::date) AS su,
              (SELECT count(*) FROM public.referrals r WHERE r.user_id = uid AND r.status <> 'rejected' AND r.first_paid_at::date = d::date) AS np
            FROM generate_series(current_date - 89, current_date, interval '1 day') d) q), '[]'::jsonb),
    'channels', COALESCE((SELECT jsonb_agg(x ORDER BY (x->>'clicks')::int DESC, x->>'channel') FROM (
        SELECT jsonb_build_object('channel', ch,
                 'clicks', COALESCE((SELECT sum(clicks) FROM public.referral_click_channels k WHERE k.code = a.code AND k.channel = ch), 0),
                 'signups', (SELECT count(*) FROM public.referrals r WHERE r.user_id = uid AND r.status <> 'rejected' AND r.channel = ch),
                 'paying', (SELECT count(*) FROM public.referrals r WHERE r.user_id = uid AND r.status IN ('active', 'review') AND r.channel = ch)) AS x
          FROM (SELECT channel AS ch FROM public.referral_click_channels WHERE code = a.code
                UNION SELECT channel FROM public.referrals WHERE user_id = uid AND channel IS NOT NULL) chs LIMIT 50) q), '[]'::jsonb),
    'payout', jsonb_build_object(
      'next_date', next_pay, 'min_cents', min_cents,
      'payable_now_cents', payable_now, 'due_next_cents', due_next,
      'held_schedule', COALESCE((SELECT jsonb_agg(jsonb_build_object('available_on', d, 'cash_cents', s, 'paid_on', public.referral_next_payout_date(d - 1)) ORDER BY d)
          FROM (SELECT available_at::date AS d, sum(cash_cents)::int AS s FROM public.referral_commissions
                 WHERE user_id = uid AND status = 'held' GROUP BY 1) q), '[]'::jsonb)),
    'payouts', COALESCE((SELECT jsonb_agg(jsonb_build_object('at', p.created_at, 'amount_cents', p.amount_cents, 'status', p.status, 'period', p.period) ORDER BY p.created_at DESC)
      FROM (SELECT * FROM public.referral_payouts WHERE user_id = uid ORDER BY created_at DESC LIMIT 36) p), '[]'::jsonb),
    'tax', jsonb_build_object(
      'year', extract(year FROM now())::int, 'paid_cents', paid_ytd,
      'threshold_cents', public.referral_setting('referral_tax_form_cents', 200000),
      'form_due', paid_ytd >= public.referral_setting('referral_tax_form_cents', 200000)));
END;
$$;

-- ── attach (sign-up through a link) now keeps the channel ──────────────────
DROP FUNCTION IF EXISTS public.referral_attach(text, text);
CREATE OR REPLACE FUNCTION public.referral_attach(p_code text, p_source text DEFAULT 'link'::text, p_channel text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $$
DECLARE uid uuid := auth.uid(); a public.referral_affiliates; c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
        me_email text; ref_email text; ref_customer text; my_customer text;
BEGIN
  IF uid IS NULL OR public.view_as_requested() THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_allowed'); END IF;
  IF public.referral_setting('referral_enabled', 0) = 0 THEN RETURN jsonb_build_object('ok', false, 'reason', 'closed'); END IF;
  SELECT * INTO a FROM public.referral_affiliates WHERE code = c AND status = 'active' AND agreement_version IS NOT NULL;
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
  INSERT INTO public.referrals (user_id, code, referred_user_id, referred_email, stripe_customer_id, source, status, channel)
  VALUES (a.user_id, c, uid, me_email, my_customer,
          CASE WHEN p_source IN ('link', 'code', 'signup') THEN p_source ELSE 'link' END, 'signed_up', public.referral_channel(p_channel))
  ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('ok', true, 'name', CASE WHEN a.show_name THEN public.referral_display_name(a.user_id) END);
END;
$$;

-- ── admin: new settings, agreement and payout columns ───────────────────────
CREATE OR REPLACE FUNCTION public.admin_referral_action(p_action text, p_args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE k text; v integer; r public.referrals; c record; lid bigint;
BEGIN
  IF NOT public.credit_is_exempt(auth.uid()) OR public.view_as_requested() THEN RAISE EXCEPTION 'admins only' USING errcode = '42501'; END IF;
  IF p_action = 'set_setting' THEN
    k := p_args->>'key'; v := (p_args->>'value')::integer;
    IF k NOT IN ('referral_enabled', 'referral_cash_rate_pct', 'referral_credit_rate_pct', 'referral_hold_days',
                 'referral_min_payout_cents', 'referral_window_days', 'referral_gift_credits',
                 'referral_agreement_version', 'referral_payout_day', 'referral_payouts_enabled', 'referral_tax_form_cents') OR v IS NULL OR v < 0 THEN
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
$$;

CREATE OR REPLACE FUNCTION public.admin_referral_overview()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $$
BEGIN
  IF NOT public.credit_is_exempt(auth.uid()) OR public.view_as_requested() THEN RAISE EXCEPTION 'admins only' USING errcode = '42501'; END IF;
  PERFORM public.referral_release_held();
  RETURN jsonb_build_object(
    'next_payout_date', public.referral_next_payout_date(current_date),
    'payouts', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', p.id, 'user_id', p.user_id, 'email', (SELECT email FROM auth.users WHERE id = p.user_id), 'amount_cents', p.amount_cents, 'status', p.status, 'period', p.period, 'at', p.created_at, 'transfer', p.stripe_transfer_id) ORDER BY p.created_at DESC) FROM (SELECT * FROM public.referral_payouts ORDER BY created_at DESC LIMIT 200) p), '[]'::jsonb),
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
          'payouts_ready', a.payouts_ready, 'payouts_status', a.payouts_status,
          'legal_name', a.legal_name, 'country', a.country, 'agreement_version', a.agreement_version,
          'agreement_at', (SELECT max(x.accepted_at) FROM public.referral_agreement_acceptances x WHERE x.user_id = a.user_id),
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
          'status', r.status, 'reject_reason', r.reject_reason, 'source', r.source, 'channel', r.channel,
          'created_at', r.created_at, 'first_paid_at', r.first_paid_at,
          'earned_cash_cents', COALESCE((SELECT sum(cash_cents) FROM public.referral_commissions c WHERE c.referral_id = r.id AND c.status NOT IN ('reversed', 'void')), 0),
          'earned_credits', COALESCE((SELECT sum(credits) FROM public.referral_commissions c WHERE c.referral_id = r.id AND c.status = 'credited'), 0)) AS x
        FROM public.referrals r ORDER BY r.created_at DESC LIMIT 500) q), '[]'::jsonb));
END;
$$;


-- ── referrals are shown to the affiliate by initials only (owner, 2026-12-19) ─
-- "J. S." for James Smith; a cancelled referral carries the date it ended.
CREATE OR REPLACE FUNCTION public.referral_initials(p_user_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NULLIF(trim(
    coalesce(upper(left(split_part(trim(p.display_name), ' ', 1), 1)) || '.', '') ||
    CASE WHEN trim(p.display_name) ~ '\s' THEN ' ' || upper(left(regexp_replace(trim(p.display_name), '^.*\s', ''), 1)) || '.' ELSE '' END), '.')
  FROM public.profiles p WHERE p.user_id = p_user_id AND coalesce(trim(p.display_name), '') <> '' LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.referral_initials(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.my_referrals()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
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
      'ended', (SELECT count(*) FROM public.referrals WHERE user_id = uid AND status = 'ended'),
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
          'name', COALESCE(public.referral_initials(r.referred_user_id), '—'),
          'plan', (SELECT plan FROM public.subscriptions WHERE user_id = r.referred_user_id),
          'status', r.status, 'since', r.created_at, 'first_paid_at', r.first_paid_at,
          'ended_at', CASE WHEN r.status = 'ended' THEN r.updated_at END) AS x
        FROM public.referrals r WHERE r.user_id = uid AND r.status <> 'rejected' LIMIT 200) q), '[]'::jsonb),
    'recent', COALESCE((SELECT jsonb_agg(x ORDER BY x->>'at' DESC) FROM (
        SELECT jsonb_build_object('at', c.created_at, 'reward', c.reward, 'cash_cents', c.cash_cents, 'credits', c.credits,
                                  'status', c.status, 'available_at', c.available_at,
                                  'name', COALESCE(public.referral_initials(r.referred_user_id), '—')) AS x
        FROM public.referral_commissions c JOIN public.referrals r ON r.id = c.referral_id
        WHERE c.user_id = uid ORDER BY c.created_at DESC LIMIT 50) q), '[]'::jsonb));
END;
$$;

-- ── grants ──────────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.referral_channel(text), public.referral_request_header(text), public.referral_next_payout_date(date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.referral_next_payout_date(date) TO service_role;
REVOKE ALL ON FUNCTION public.referral_lookup(text, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.referral_lookup(text, boolean, text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.referral_join(text, integer, text, boolean), public.referral_attach(text, text, text),
  public.referral_settings_update(text, boolean), public.my_affiliate_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.referral_join(text, integer, text, boolean), public.referral_attach(text, text, text),
  public.referral_settings_update(text, boolean), public.my_affiliate_dashboard() TO authenticated;
