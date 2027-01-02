-- Skool members' discount (owner, 2027-01-02): 30% off a monthly Believer or Minister plan (and
-- Walk in Victory) for as long as the person stays a paid member of the owner's Skool community.
--
-- One shared private link, /skool/<code>, posted inside the community. Everyone who uses it is
-- listed in Admin with the name they use on Skool, and an admin ends the discount when they
-- leave. The price itself is a Stripe coupon (mos_skool_30_v1); these tables say who may have it.

CREATE TABLE IF NOT EXISTS public.skool_links (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code       text NOT NULL UNIQUE DEFAULT left(replace(gen_random_uuid()::text, '-', ''), 12),
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at  timestamptz
);
-- One live link at a time.
CREATE UNIQUE INDEX IF NOT EXISTS skool_links_one_open ON public.skool_links ((true)) WHERE closed_at IS NULL;

CREATE TABLE IF NOT EXISTS public.skool_members (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE, -- empty until the account is made
  email                  text NOT NULL,                                           -- the MinistryOS email
  skool_name             text NOT NULL,
  skool_email            text NOT NULL,
  -- pending: opened checkout, no plan yet. ending: told the price goes up on full_price_on.
  status                 text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'ending', 'ended')),
  stripe_subscription_id text,
  started_at             timestamptz,
  ending_at              timestamptz,
  full_price_on          timestamptz,
  reminded_at            timestamptz,
  ended_at               timestamptz,
  created_at             timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS skool_members_email ON public.skool_members (lower(email));
CREATE INDEX IF NOT EXISTS skool_members_skool_email ON public.skool_members (lower(skool_email));
COMMENT ON TABLE public.skool_members IS
  'Who has the Skool discount. RLS on with no policy: read only through admin_skool_overview and the service role.';
ALTER TABLE public.skool_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skool_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.skool_links, public.skool_members FROM anon, authenticated;

-- May this person have the discount? Writes their row (pending) and answers its id, or says why not.
CREATE OR REPLACE FUNCTION public.skool_claim(p_code text, p_user uuid, p_email text, p_skool_name text, p_skool_email text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.skool_members; v_id uuid;
BEGIN
  -- One at a time, so two people can't claim the same Skool email together.
  PERFORM pg_advisory_xact_lock(hashtext('skool_claim'));
  IF NOT EXISTS (SELECT 1 FROM public.skool_links WHERE code = p_code AND closed_at IS NULL) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'bad_link');
  END IF;
  IF p_user IS NOT NULL THEN
    -- One discount per person: a founding tester's half price is the better one.
    IF EXISTS (SELECT 1 FROM public.founder_invites WHERE redeemed_by = p_user AND (video_received_at IS NOT NULL OR free_until > now())) THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'founder');
    END IF;
    IF EXISTS (SELECT 1 FROM public.byo_plans WHERE user_id = p_user AND active) THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'own_key');
    END IF;
    IF public.credit_is_exempt(p_user) OR EXISTS (SELECT 1 FROM public.credit_balances WHERE user_id = p_user AND unlimited) THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'not_billed');
    END IF;
  END IF;

  SELECT * INTO m FROM public.skool_members
   WHERE user_id = p_user OR lower(email) = lower(p_email)
   ORDER BY (user_id IS NOT DISTINCT FROM p_user) DESC LIMIT 1;
  IF m.user_id IS NOT NULL AND m.user_id IS DISTINCT FROM p_user THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'skool_used');
  END IF;
  IF m.status IN ('ending', 'ended') THEN RETURN jsonb_build_object('ok', false, 'reason', 'ended'); END IF;
  IF EXISTS (SELECT 1 FROM public.skool_members WHERE lower(skool_email) = lower(p_skool_email) AND status <> 'pending'
                                                   AND id IS DISTINCT FROM m.id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'skool_used');
  END IF;

  -- A leftover unfinished checkout under this email, when the account already has its own row.
  DELETE FROM public.skool_members WHERE lower(email) = lower(p_email) AND id <> m.id AND status = 'pending';
  IF EXISTS (SELECT 1 FROM public.skool_members WHERE lower(email) = lower(p_email) AND id <> m.id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'skool_used');
  END IF;

  IF m.id IS NULL THEN
    INSERT INTO public.skool_members (user_id, email, skool_name, skool_email)
      VALUES (p_user, lower(p_email), p_skool_name, lower(p_skool_email)) RETURNING id INTO v_id;
  ELSE
    UPDATE public.skool_members SET user_id = COALESCE(user_id, p_user), email = lower(p_email),
           skool_name = p_skool_name, skool_email = lower(p_skool_email) WHERE id = m.id RETURNING id INTO v_id;
  END IF;
  RETURN jsonb_build_object('ok', true, 'id', v_id);
END $$;
REVOKE ALL ON FUNCTION public.skool_claim(text, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.skool_claim(text, uuid, text, text, text) TO service_role;

-- ── Admin ─────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_skool_overview()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._founder_admin_only();
  RETURN jsonb_build_object(
    'code', (SELECT code FROM public.skool_links WHERE closed_at IS NULL),
    'members', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', m.id, 'user_id', m.user_id, 'email', COALESCE(u.email, m.email), 'name', p.display_name,
        'skool_name', m.skool_name, 'skool_email', m.skool_email, 'status', m.status, 'started_at', m.started_at,
        'full_price_on', m.full_price_on, 'ended_at', m.ended_at,
        'plan', s.plan, 'victory', COALESCE(s.victory_addon, false),
        'subscribed', s.stripe_subscription_id IS NOT NULL) ORDER BY m.started_at DESC NULLS LAST)
      FROM public.skool_members m
      LEFT JOIN auth.users u ON u.id = m.user_id
      LEFT JOIN public.profiles p ON p.user_id = m.user_id
      LEFT JOIN public.subscriptions s ON s.user_id = m.user_id
      WHERE m.status <> 'pending'), '[]'::jsonb));
END $$;

-- 'new' replaces the link (the old one stops at once); 'close' stops it with no new one.
CREATE OR REPLACE FUNCTION public.admin_skool_link(p_action text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c text;
BEGIN
  PERFORM public._founder_admin_only();
  IF p_action NOT IN ('new', 'close') THEN RAISE EXCEPTION 'unknown action'; END IF;
  UPDATE public.skool_links SET closed_at = now() WHERE closed_at IS NULL;
  IF p_action = 'new' THEN INSERT INTO public.skool_links DEFAULT VALUES RETURNING code INTO c; END IF;
  RETURN c;
END $$;
REVOKE ALL ON FUNCTION public.admin_skool_overview(), public.admin_skool_link(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_skool_overview(), public.admin_skool_link(text) TO authenticated;

-- The signed affiliate agreement promises a share of every referral. While this is 1 that is
-- honoured for someone who used an affiliate link and then the Skool link; set it to 0 once the
-- agreement has changed and its 30 days' notice has run (owner's decision, 2027-01-02).
INSERT INTO public.credit_settings (key, value) VALUES ('referral_pays_on_skool', 1) ON CONFLICT (key) DO NOTHING;

-- Reminders, and taking the discount off when its date comes. Calls out only when someone is ending.
SELECT cron.schedule('skool-discount-sweep', '23 * * * *', $cron$
  SELECT net.http_post(
    url := 'https://bxsoxypoztuahqffutge.supabase.co/functions/v1/skool-discount',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('action', 'sweep',
      'token', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'ai_dev_scheduler_token' LIMIT 1)),
    timeout_milliseconds := 30000)
  WHERE EXISTS (SELECT 1 FROM public.skool_members WHERE status = 'ending')
$cron$);

INSERT INTO public.skool_links DEFAULT VALUES ON CONFLICT DO NOTHING;
