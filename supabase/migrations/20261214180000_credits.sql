-- Credits: every AI feature costs credits; plans grant a monthly allowance,
-- the 7-day trial grants a one-off amount, and packs add credits that last a year.
-- Approved by the owner 2026-12-14 (pricing doc "Ministry OS credit pricing").
--
-- Server-only. Nothing here is writable by a signed-in user: balances and the
-- ledger are changed only by these SECURITY DEFINER functions, which are granted
-- to service_role alone (edge functions) or run inside triggers.
--
-- Where credits are charged:
--   * ai_jobs (sermon and study generations): a BEFORE INSERT trigger charges,
--     and a failed job is refunded by an AFTER UPDATE trigger. Every caller that
--     creates a job goes through it, so no edge function can forget.
--   * chat-type functions call spend_credits / refund_credits themselves
--     (supabase/functions/_shared/credits.ts).
--
-- Plans (plan_catalog) and per-feature prices (credit_prices) are rows, so a
-- price or allowance change is an UPDATE, not a deploy.

-- ── catalog ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.plan_catalog (
  plan            text PRIMARY KEY,
  label           text NOT NULL,
  monthly_credits integer NOT NULL DEFAULT 0,
  groups          text[] NOT NULL DEFAULT '{}',   -- feature groups the plan unlocks
  sort            integer NOT NULL DEFAULT 0
);

INSERT INTO public.plan_catalog (plan, label, monthly_credits, groups, sort) VALUES
  ('free',     'Free',     0,   '{}',                    0),
  ('believer', 'Believer', 150, '{study,any}',           1),
  ('minister', 'Minister', 350, '{study,sermon,any}',    2)
ON CONFLICT (plan) DO UPDATE SET label = EXCLUDED.label, monthly_credits = EXCLUDED.monthly_credits,
  groups = EXCLUDED.groups, sort = EXCLUDED.sort;

-- The Walk in Victory add-on: unlocks the 'victory' group and adds credits.
CREATE TABLE IF NOT EXISTS public.credit_settings (
  key   text PRIMARY KEY,
  value integer NOT NULL
);
INSERT INTO public.credit_settings (key, value) VALUES
  ('victory_addon_credits', 50),
  ('trial_credits', 75),
  ('trial_days', 7),
  ('pack_months', 12)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

CREATE TABLE IF NOT EXISTS public.credit_prices (
  feature  text PRIMARY KEY,
  credits  numeric NOT NULL CHECK (credits >= 0),
  grp      text NOT NULL CHECK (grp IN ('study', 'sermon', 'victory', 'any')),
  label    text NOT NULL
);

INSERT INTO public.credit_prices (feature, credits, grp, label) VALUES
  -- A sermon draft's credits depend on complexity and voice reference (4–16);
  -- job-dispatcher works them out with sermonCredits() in
  -- _shared/writing-complexity.ts and passes them as input_payload.credit_units.
  ('sermon',           1, 'sermon',  'Sermon draft (per credit unit)'),
  ('sermon_chat',      3, 'sermon',  'Sermon Assistant message'),
  ('sermon_edit',      1, 'sermon',  'Section rewrite or topic ideas'),
  ('notes_build',     15, 'sermon',  'Notes to message: build'),
  ('notes_step',       1, 'sermon',  'Notes to message: interpret or structure'),
  ('voice_analysis',   6, 'sermon',  'Voice profile analysis'),
  ('voice_coach',      1, 'sermon',  'Voice coaching'),
  ('study',            6, 'study',   'Full study'),
  ('study_chat',       1, 'study',   'Study assistant message'),
  ('study_tool',       1, 'study',   'Reader and study tools'),
  ('study_guide',      1, 'study',   'Guided study answer check'),
  ('victory_chat',     1, 'victory', 'Michael message'),
  ('read_aloud',       1, 'any',     'Read aloud'),
  ('transcription',  0.2, 'any',     'Transcription (per minute)')
ON CONFLICT (feature) DO UPDATE SET credits = EXCLUDED.credits, grp = EXCLUDED.grp, label = EXCLUDED.label;

-- ── per-user state ───────────────────────────────────────────────────────────
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS victory_addon boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.credit_balances (
  user_id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  trial_credits    integer NOT NULL DEFAULT 0 CHECK (trial_credits >= 0),
  trial_ends_at    timestamptz,
  plan_credits     integer NOT NULL DEFAULT 0 CHECK (plan_credits >= 0),
  plan_allowance   integer NOT NULL DEFAULT 0,          -- what the current period granted
  plan_period_end  timestamptz,
  pack_credits     integer NOT NULL DEFAULT 0 CHECK (pack_credits >= 0),
  pack_expires_at  timestamptz,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credit_ledger (
  id           bigserial PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind         text NOT NULL CHECK (kind IN ('spend', 'refund', 'grant_trial', 'grant_plan', 'grant_pack', 'adjust')),
  delta        integer NOT NULL,                        -- negative for a spend
  split        jsonb NOT NULL DEFAULT '{}'::jsonb,      -- {"trial":n,"plan":n,"pack":n}
  feature      text,
  ref          text,                                    -- job id, Stripe id, …
  refunded_at  timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS credit_ledger_user_idx ON public.credit_ledger (user_id, created_at DESC);
-- A Stripe event must never grant the same pack or period twice.
CREATE UNIQUE INDEX IF NOT EXISTS credit_ledger_grant_once
  ON public.credit_ledger (kind, ref) WHERE kind IN ('grant_pack', 'grant_plan') AND ref IS NOT NULL;

ALTER TABLE public.ai_jobs ADD COLUMN IF NOT EXISTS credit_ledger_id bigint;

-- ── RLS: read your own, write nothing ────────────────────────────────────────
ALTER TABLE public.plan_catalog    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_prices   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger   ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read plans" ON public.plan_catalog;
CREATE POLICY "Anyone can read plans" ON public.plan_catalog FOR SELECT USING (true);
DROP POLICY IF EXISTS "Anyone can read credit settings" ON public.credit_settings;
CREATE POLICY "Anyone can read credit settings" ON public.credit_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Anyone can read credit prices" ON public.credit_prices;
CREATE POLICY "Anyone can read credit prices" ON public.credit_prices FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users read own credit balance" ON public.credit_balances;
CREATE POLICY "Users read own credit balance" ON public.credit_balances FOR SELECT
  USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users read own credit ledger" ON public.credit_ledger;
CREATE POLICY "Users read own credit ledger" ON public.credit_ledger FOR SELECT
  USING ((SELECT auth.uid()) = user_id);

-- ── plan names: pro → believer, minister_plus → minister ─────────────────────
-- The two existing accounts are both minister_plus with no Stripe subscription.
-- They keep Minister with the Victory add-on; the owner is exempt from credits
-- anyway, and the other account gets one month of Minister credits below.
UPDATE public.subscriptions SET plan = 'believer' WHERE plan = 'pro';
UPDATE public.subscriptions SET plan = 'minister', victory_addon = true WHERE plan = 'minister_plus';

-- ── helpers ──────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.credit_is_exempt(p_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_user_id AND role::text IN ('owner', 'admin'));
$$;

-- Ensure a balance row exists (accounts created before credits existed).
CREATE OR REPLACE FUNCTION public.credit_row(p_user_id uuid)
RETURNS public.credit_balances LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.credit_balances;
BEGIN
  INSERT INTO public.credit_balances (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT * INTO b FROM public.credit_balances WHERE user_id = p_user_id FOR UPDATE;
  RETURN b;
END;
$$;

-- What a user can spend right now, by bucket. Read-only; used by the app too.
CREATE OR REPLACE FUNCTION public.credit_summary(p_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  b public.credit_balances;
  s public.subscriptions;
  trial_live boolean;
  plan_live boolean;
  pack_live boolean;
BEGIN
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
    'pack',            CASE WHEN pack_live THEN COALESCE(b.pack_credits, 0) ELSE 0 END,
    'pack_expires_at', b.pack_expires_at,
    'total',           (CASE WHEN trial_live THEN b.trial_credits ELSE 0 END)
                     + (CASE WHEN plan_live THEN b.plan_credits ELSE 0 END)
                     + (CASE WHEN pack_live THEN COALESCE(b.pack_credits, 0) ELSE 0 END)
  );
END;
$$;

-- The caller's own summary, for the app (no user id argument to forge).
CREATE OR REPLACE FUNCTION public.my_credits()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE public.credit_summary(auth.uid()) END;
$$;

-- ── spend / refund ───────────────────────────────────────────────────────────
-- Returns {ok, spent, ledger_id, remaining} or {ok:false, reason, message}.
-- reason: 'locked' (plan does not include it), 'no_credits', 'unknown_feature'.
CREATE OR REPLACE FUNCTION public.spend_credits(
  p_user_id uuid, p_feature text, p_units numeric DEFAULT 1, p_ref text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  unlocked := trial_live OR pack_live
    OR (price.grp = 'victory' AND COALESCE(sub.victory_addon, false) AND COALESCE(sub.plan, 'free') <> 'free')
    OR (price.grp = ANY (COALESCE(cat.groups, '{}')));
  IF NOT unlocked THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'locked', 'group', price.grp,
      'message', CASE price.grp
        WHEN 'sermon'  THEN 'The Message Builder is part of the Minister plan. See Plans to upgrade, or add a credit pack.'
        WHEN 'victory' THEN 'Walk in Victory is an add-on to the Believer and Minister plans. See Plans to add it.'
        ELSE 'This is part of the Believer and Minister plans. See Plans to upgrade, or add a credit pack.'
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
$$;

-- Give back a spend (the AI call failed). Safe to call twice.
CREATE OR REPLACE FUNCTION public.refund_credits(p_ledger_id bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.credit_ledger;
BEGIN
  IF p_ledger_id IS NULL THEN RETURN false; END IF;
  UPDATE public.credit_ledger SET refunded_at = now()
   WHERE id = p_ledger_id AND kind = 'spend' AND refunded_at IS NULL
  RETURNING * INTO l;
  IF NOT FOUND THEN RETURN false; END IF;

  PERFORM public.credit_row(l.user_id);
  UPDATE public.credit_balances SET
    trial_credits = trial_credits + COALESCE((l.split ->> 'trial')::int, 0),
    plan_credits  = plan_credits  + COALESCE((l.split ->> 'plan')::int, 0),
    pack_credits  = pack_credits  + COALESCE((l.split ->> 'pack')::int, 0),
    updated_at    = now()
  WHERE user_id = l.user_id;

  INSERT INTO public.credit_ledger (user_id, kind, delta, split, feature, ref)
  VALUES (l.user_id, 'refund', -l.delta, l.split, l.feature, l.id::text);
  RETURN true;
END;
$$;

-- ── grants (from the Stripe webhook) ─────────────────────────────────────────
-- A paid subscription invoice. p_mode 'reset' (new period: allowance replaces
-- what was left, no rollover) or 'topup' (upgrade mid-period: add the difference).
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
      plan_period_end = p_period_end, updated_at = now() WHERE user_id = p_user_id;
  END IF;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'grant_plan', added, jsonb_build_object('plan', added), p_ref);
  RETURN jsonb_build_object('ok', true, 'added', added);
END;
$$;

-- Subscription ended: plan credits stop at once (packs and trial are untouched).
CREATE OR REPLACE FUNCTION public.end_plan_credits(p_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.credit_row(p_user_id);
  UPDATE public.credit_balances SET plan_credits = 0, plan_allowance = 0, plan_period_end = now(), updated_at = now()
   WHERE user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.grant_pack_credits(p_user_id uuid, p_credits integer, p_ref text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE months integer;
BEGIN
  IF p_ref IS NOT NULL AND EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'grant_pack' AND ref = p_ref) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;
  SELECT value INTO months FROM public.credit_settings WHERE key = 'pack_months';
  PERFORM public.credit_row(p_user_id);
  -- Simplification: one expiry for all pack credits, pushed out by each purchase.
  UPDATE public.credit_balances SET
    pack_credits = CASE WHEN pack_expires_at IS NOT NULL AND pack_expires_at <= now() THEN 0 ELSE pack_credits END + p_credits,
    pack_expires_at = now() + make_interval(months => COALESCE(months, 12)),
    updated_at = now()
  WHERE user_id = p_user_id;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (p_user_id, 'grant_pack', p_credits, jsonb_build_object('pack', p_credits), p_ref);
  RETURN jsonb_build_object('ok', true, 'added', p_credits);
END;
$$;

-- ── trial on sign-up ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user_credits()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer; d integer;
BEGIN
  SELECT value INTO n FROM public.credit_settings WHERE key = 'trial_credits';
  SELECT value INTO d FROM public.credit_settings WHERE key = 'trial_days';
  INSERT INTO public.credit_balances (user_id, trial_credits, trial_ends_at)
  VALUES (NEW.id, COALESCE(n, 75), now() + make_interval(days => COALESCE(d, 7)))
  ON CONFLICT (user_id) DO NOTHING;
  INSERT INTO public.credit_ledger (user_id, kind, delta, split, ref)
  VALUES (NEW.id, 'grant_trial', COALESCE(n, 75), jsonb_build_object('trial', COALESCE(n, 75)), 'signup');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_credits ON auth.users;
CREATE TRIGGER on_auth_user_created_credits AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_credits();

-- ── sermon and study jobs ────────────────────────────────────────────────────
-- A job's feature is its job_type. input_payload.credit_units (set only by
-- job-dispatcher, which runs as the service role) multiplies the price: a
-- sermon's credits come from its complexity and voice reference.
-- Users can no longer insert or update ai_jobs themselves (policies dropped
-- below; the app never did), so neither the units nor a "failed" status that
-- triggers a refund can be forged.
CREATE OR REPLACE FUNCTION public.charge_ai_job()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; units numeric;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.credit_prices WHERE feature = NEW.job_type) THEN
    RETURN NEW;   -- job types with no price are not charged
  END IF;
  units := COALESCE(NULLIF(NEW.input_payload ->> 'credit_units', '')::numeric, 1);
  r := public.spend_credits(NEW.user_id, NEW.job_type, units, NULL);
  IF NOT COALESCE((r ->> 'ok')::boolean, false) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = r ->> 'message';
  END IF;
  NEW.credit_ledger_id := NULLIF(r ->> 'ledger_id', '')::bigint;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Users can create their own ai_jobs" ON public.ai_jobs;
DROP POLICY IF EXISTS "Users can update their own ai_jobs" ON public.ai_jobs;

CREATE OR REPLACE FUNCTION public.refund_failed_ai_job()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'failed' AND OLD.status IS DISTINCT FROM 'failed' AND NEW.credit_ledger_id IS NOT NULL THEN
    PERFORM public.refund_credits(NEW.credit_ledger_id);
    UPDATE public.credit_ledger SET ref = NEW.id::text WHERE id = NEW.credit_ledger_id AND ref IS NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ai_jobs_charge_credits ON public.ai_jobs;
CREATE TRIGGER ai_jobs_charge_credits BEFORE INSERT ON public.ai_jobs
  FOR EACH ROW EXECUTE FUNCTION public.charge_ai_job();
DROP TRIGGER IF EXISTS ai_jobs_refund_credits ON public.ai_jobs;
CREATE TRIGGER ai_jobs_refund_credits AFTER UPDATE OF status ON public.ai_jobs
  FOR EACH ROW EXECUTE FUNCTION public.refund_failed_ai_job();

-- Tag the spend with the job id once the row exists.
CREATE OR REPLACE FUNCTION public.tag_ai_job_credit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.credit_ledger_id IS NOT NULL THEN
    UPDATE public.credit_ledger SET ref = NEW.id::text WHERE id = NEW.credit_ledger_id AND ref IS NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS ai_jobs_tag_credit ON public.ai_jobs;
CREATE TRIGGER ai_jobs_tag_credit AFTER INSERT ON public.ai_jobs
  FOR EACH ROW EXECUTE FUNCTION public.tag_ai_job_credit();

-- ── existing accounts ────────────────────────────────────────────────────────
-- Everyone gets a balance row. Non-exempt paid accounts with no Stripe
-- subscription (only the second Minister account today) get one month of their
-- plan so nothing stops working on the day credits switch on.
INSERT INTO public.credit_balances (user_id)
SELECT id FROM auth.users ON CONFLICT (user_id) DO NOTHING;

UPDATE public.credit_balances b SET
  plan_credits = pc.monthly_credits + CASE WHEN s.victory_addon THEN (SELECT value FROM public.credit_settings WHERE key = 'victory_addon_credits') ELSE 0 END,
  plan_allowance = pc.monthly_credits + CASE WHEN s.victory_addon THEN (SELECT value FROM public.credit_settings WHERE key = 'victory_addon_credits') ELSE 0 END,
  plan_period_end = now() + interval '30 days',
  updated_at = now()
FROM public.subscriptions s JOIN public.plan_catalog pc ON pc.plan = s.plan
WHERE s.user_id = b.user_id AND s.plan <> 'free' AND s.stripe_subscription_id IS NULL
  AND NOT public.credit_is_exempt(b.user_id) AND b.plan_period_end IS NULL;

-- ── privileges ───────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION public.spend_credits(uuid, text, numeric, text)   FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_credits(bigint)                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grant_plan_credits(uuid, integer, timestamptz, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.end_plan_credits(uuid)                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.grant_pack_credits(uuid, integer, text)    FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.credit_summary(uuid)                       FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.credit_row(uuid)                           FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.credit_is_exempt(uuid)                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user_credits()                  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.charge_ai_job()                            FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_failed_ai_job()                     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tag_ai_job_credit()                        FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.spend_credits(uuid, text, numeric, text), public.refund_credits(bigint),
  public.grant_plan_credits(uuid, integer, timestamptz, text, text), public.end_plan_credits(uuid),
  public.grant_pack_credits(uuid, integer, text), public.credit_summary(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.my_credits() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_credits() TO authenticated;
