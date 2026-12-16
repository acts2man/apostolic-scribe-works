-- Per-user API usage: every Anthropic / OpenAI call is recorded on ai_usage_events,
-- and the admin dashboard reads it per user, with the credits the member was charged
-- set against what the calls really cost.

ALTER TABLE public.ai_usage_events
  ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'anthropic',
  ADD COLUMN IF NOT EXISTS operation text,
  ADD COLUMN IF NOT EXISTS feature text,
  ADD COLUMN IF NOT EXISTS request_id uuid,
  ADD COLUMN IF NOT EXISTS units numeric,
  ADD COLUMN IF NOT EXISTS units_kind text,
  ADD COLUMN IF NOT EXISTS status_code integer;

CREATE INDEX IF NOT EXISTS ai_usage_events_user_created_idx ON public.ai_usage_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ai_usage_events_request_idx ON public.ai_usage_events (request_id) WHERE request_id IS NOT NULL;

-- 1 credit is worth up to $0.05 of AI cost (approved pricing).
CREATE OR REPLACE FUNCTION public.admin_api_usage_by_user(p_days integer DEFAULT 30)
RETURNS TABLE (
  user_id uuid, email text, display_name text, plan text,
  calls bigint, input_tokens bigint, output_tokens bigint,
  cost_usd numeric, credits_spent numeric, credit_value_usd numeric, margin_usd numeric,
  last_call timestamptz
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  RETURN QUERY
  WITH u AS (
    SELECT e.user_id, count(*) AS calls, sum(e.input_tokens + e.cache_read_tokens + e.cache_write_tokens) AS it,
           sum(e.output_tokens) AS ot, sum(e.cost_usd) AS cost, max(e.created_at) AS last_call
    FROM ai_usage_events e
    WHERE e.created_at >= now() - make_interval(days => p_days) AND e.user_id IS NOT NULL
    GROUP BY e.user_id
  ), c AS (
    SELECT l.user_id, sum(-l.delta)::numeric AS credits
    FROM credit_ledger l
    WHERE l.kind = 'spend' AND l.refunded_at IS NULL AND l.created_at >= now() - make_interval(days => p_days)
    GROUP BY l.user_id
  ), ids AS (SELECT u.user_id FROM u UNION SELECT c.user_id FROM c)
  SELECT ids.user_id, au.email::text, p.display_name, COALESCE(s.plan, 'free'),
         COALESCE(u.calls, 0)::bigint, COALESCE(u.it, 0)::bigint, COALESCE(u.ot, 0)::bigint,
         COALESCE(u.cost, 0)::numeric, COALESCE(c.credits, 0)::numeric, COALESCE(c.credits, 0) * 0.05,
         COALESCE(c.credits, 0) * 0.05 - COALESCE(u.cost, 0), u.last_call
  FROM ids
  LEFT JOIN u ON u.user_id = ids.user_id
  LEFT JOIN c ON c.user_id = ids.user_id
  LEFT JOIN auth.users au ON au.id = ids.user_id
  LEFT JOIN profiles p ON p.user_id = ids.user_id
  LEFT JOIN subscriptions s ON s.user_id = ids.user_id
  ORDER BY COALESCE(u.cost, 0) DESC;
END $$;

-- One member, in full: by feature (credits vs real cost), by model, by function, and the latest calls.
CREATE OR REPLACE FUNCTION public.admin_user_api_breakdown(p_user uuid, p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE out jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'admins only'; END IF;
  WITH ev AS (
    SELECT e.*, COALESCE(e.feature, j.job_type, e.function_name) AS feat
    FROM ai_usage_events e LEFT JOIN ai_jobs j ON j.id = e.job_id
    WHERE e.user_id = p_user AND e.created_at >= now() - make_interval(days => p_days)
  ), led AS (
    SELECT COALESCE(l.feature, 'other') AS feat, sum(-l.delta) AS credits, count(*) AS charges
    FROM credit_ledger l
    WHERE l.user_id = p_user AND l.kind = 'spend' AND l.refunded_at IS NULL
      AND l.created_at >= now() - make_interval(days => p_days)
    GROUP BY 1
  ), evf AS (
    SELECT feat, count(*) AS calls, sum(cost_usd) AS cost,
           sum(input_tokens + cache_read_tokens + cache_write_tokens) AS it, sum(output_tokens) AS ot
    FROM ev GROUP BY feat
  ), feats AS (
    SELECT COALESCE(evf.feat, led.feat) AS feature, COALESCE(evf.calls, 0) AS calls,
           COALESCE(evf.cost, 0) AS cost_usd, COALESCE(evf.it, 0) AS input_tokens, COALESCE(evf.ot, 0) AS output_tokens,
           COALESCE(led.credits, 0) AS credits, COALESCE(led.charges, 0) AS charges,
           COALESCE(led.credits, 0) * 0.05 AS credit_value_usd,
           COALESCE(led.credits, 0) * 0.05 - COALESCE(evf.cost, 0) AS margin_usd
    FROM evf FULL JOIN led ON led.feat = evf.feat
  )
  SELECT jsonb_build_object(
    'by_feature', COALESCE((SELECT jsonb_agg(to_jsonb(f) ORDER BY f.cost_usd DESC) FROM feats f), '[]'::jsonb),
    'by_model', COALESCE((SELECT jsonb_agg(m ORDER BY m.cost_usd DESC) FROM (
        SELECT provider, model, count(*) AS calls, sum(input_tokens) AS input_tokens, sum(output_tokens) AS output_tokens,
               sum(cache_read_tokens) AS cache_read_tokens, sum(cache_write_tokens) AS cache_write_tokens, sum(cost_usd) AS cost_usd
        FROM ev GROUP BY provider, model) m), '[]'::jsonb),
    'by_function', COALESCE((SELECT jsonb_agg(x ORDER BY x.cost_usd DESC) FROM (
        SELECT function_name, count(*) AS calls, sum(cost_usd) AS cost_usd FROM ev GROUP BY function_name) x), '[]'::jsonb),
    'recent', COALESCE((SELECT jsonb_agg(r) FROM (
        SELECT created_at, function_name, feat AS feature, label, provider, operation, model, input_tokens, output_tokens,
               cache_read_tokens, cache_write_tokens, units, units_kind, cost_usd, duration_ms, status_code
        FROM ev ORDER BY created_at DESC LIMIT 100) r), '[]'::jsonb)
  ) INTO out;
  RETURN out;
END $$;

REVOKE ALL ON FUNCTION public.admin_api_usage_by_user(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_user_api_breakdown(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_api_usage_by_user(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_user_api_breakdown(uuid, integer) TO authenticated;
