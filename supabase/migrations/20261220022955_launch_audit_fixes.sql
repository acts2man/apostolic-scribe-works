-- Launch audit fixes (2026-12-20).
--
-- 1. Monthly -> yearly gave a short first month. Stripe starts a new billing cycle when the
--    interval changes, and the prorated invoice arrives as billing_reason subscription_update,
--    which grant_plan_credits treated as a top-up: the member kept what was left of the old
--    month and got no fresh allowance, although they had just paid for a full year. A top-up
--    that opens a new yearly cycle (a period longer than 40 days with a different anchor) is
--    now a reset: a full month of credits from the new anchor. Believer <-> Minister inside the
--    same cycle keeps its anchor and is still a top-up.
--
-- 2. Sermon and study jobs left 'pending' or 'processing' by a worker that was killed (edge
--    wall clock, out of memory) were only failed, and their credits refunded, when the SAME
--    member started another job. A member who never retried kept the charge. A cron job now
--    fails them for everyone every 5 minutes; the existing ai_jobs_refund_credits trigger
--    refunds each one. Thresholds are the dispatcher's own (pending 3 min, processing 6 min).

CREATE OR REPLACE FUNCTION public.grant_plan_credits(p_user_id uuid, p_allowance integer, p_period_end timestamp with time zone, p_mode text, p_ref text, p_anchor timestamp with time zone DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE b public.credit_balances; added integer; month_end timestamptz; new_year_cycle boolean;
BEGIN
  IF p_ref IS NOT NULL AND EXISTS (SELECT 1 FROM public.credit_ledger WHERE kind = 'grant_plan' AND ref = p_ref) THEN
    RETURN jsonb_build_object('ok', true, 'duplicate', true);
  END IF;
  -- A period longer than a month (yearly billing) gives one month of credits at a time.
  month_end := CASE WHEN p_anchor IS NOT NULL AND p_period_end - p_anchor > interval '40 days'
                    THEN public.plan_month_end(p_anchor, p_period_end) ELSE p_period_end END;
  b := public.credit_row(p_user_id);
  -- A change that starts a new yearly cycle (monthly -> yearly) is paid as a full new period.
  new_year_cycle := p_anchor IS NOT NULL AND p_period_end - p_anchor > interval '40 days'
                    AND b.plan_cycle_anchor IS DISTINCT FROM p_anchor;
  IF p_mode = 'topup' AND NOT new_year_cycle AND b.plan_period_end IS NOT NULL AND b.plan_period_end > now() THEN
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

CREATE OR REPLACE FUNCTION public.reap_stuck_ai_jobs()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n integer := 0; m integer := 0;
BEGIN
  UPDATE public.ai_jobs SET status = 'failed',
    error_message = 'This generation timed out — it did not finish within the expected time. Please try generating again.'
   WHERE status = 'processing' AND created_at < now() - interval '6 minutes';
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.ai_jobs SET status = 'failed',
    error_message = 'This generation never started — the worker was not reachable. Please try generating again.'
   WHERE status = 'pending' AND created_at < now() - interval '3 minutes';
  GET DIAGNOSTICS m = ROW_COUNT;
  RETURN n + m;
END;
$function$;
REVOKE ALL ON FUNCTION public.reap_stuck_ai_jobs() FROM PUBLIC, anon, authenticated;

DO $cron$
BEGIN
  PERFORM cron.unschedule('reap-stuck-ai-jobs') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'reap-stuck-ai-jobs');
  PERFORM cron.schedule('reap-stuck-ai-jobs', '*/5 * * * *', 'select public.reap_stuck_ai_jobs()');
END
$cron$;
