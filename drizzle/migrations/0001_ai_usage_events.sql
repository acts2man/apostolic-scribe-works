-- ─────────────────────────────────────────────────────────────────────────────
-- AI usage + cost tracking
--
-- Every Claude call an edge function makes records one row here. Cost is
-- computed and STORED at write time (not derived at read time) so historical
-- spend stays accurate even when model prices change later.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ai_usage_events (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  job_id              uuid,
  function_name       text NOT NULL,
  label               text,
  model               text NOT NULL,
  input_tokens        integer NOT NULL DEFAULT 0,
  output_tokens       integer NOT NULL DEFAULT 0,
  cache_read_tokens   integer NOT NULL DEFAULT 0,
  cache_write_tokens  integer NOT NULL DEFAULT 0,
  cost_usd            numeric(12,6) NOT NULL DEFAULT 0,
  duration_ms         integer,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_usage_events_created_at_idx ON public.ai_usage_events (created_at DESC);
CREATE INDEX IF NOT EXISTS ai_usage_events_user_id_idx    ON public.ai_usage_events (user_id);
CREATE INDEX IF NOT EXISTS ai_usage_events_function_idx   ON public.ai_usage_events (function_name);
CREATE INDEX IF NOT EXISTS ai_usage_events_model_idx      ON public.ai_usage_events (model);

ALTER TABLE public.ai_usage_events ENABLE ROW LEVEL SECURITY;

-- Admins see everything (this is what powers the API Costs dashboard).
DROP POLICY IF EXISTS "Admins can view all usage" ON public.ai_usage_events;
CREATE POLICY "Admins can view all usage"
  ON public.ai_usage_events FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- A user may see their own usage (supports a future per-user usage view).
DROP POLICY IF EXISTS "Users can view their own usage" ON public.ai_usage_events;
CREATE POLICY "Users can view their own usage"
  ON public.ai_usage_events FOR SELECT
  USING (auth.uid() = user_id);

-- No INSERT/UPDATE/DELETE policy on purpose: only the service role (edge
-- functions) writes here, and service role bypasses RLS. Clients can never
-- forge or alter a usage row.

GRANT SELECT ON public.ai_usage_events TO authenticated;
