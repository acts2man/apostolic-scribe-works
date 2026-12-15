-- Error reporting (production readiness, 2026-12-15).
--
-- Before this, a crash in the browser or a failing edge function was visible only
-- in that one person's console or in Supabase's function logs, which nobody reads.
-- Now both land in one table that the admin dashboard shows (Admin → Errors).
--
--   source 'client'  browser crashes, unhandled errors, failed function calls
--                    (sent through the report-error function)
--   source 'server'  an edge function that threw or answered 5xx
--                    (_shared/report.ts, called from withCredits)
--
-- Members cannot read or write it. Admins and the owner can read it.

CREATE TABLE IF NOT EXISTS public.app_errors (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  timestamptz NOT NULL DEFAULT now(),
  source      text NOT NULL CHECK (source IN ('client', 'server')),
  where_      text,                 -- page path or function name
  message     text NOT NULL,
  stack       text,
  context     jsonb NOT NULL DEFAULT '{}'::jsonb,
  user_id     uuid,
  user_agent  text,
  release     text
);
CREATE INDEX IF NOT EXISTS app_errors_created_idx ON public.app_errors (created_at DESC);

ALTER TABLE public.app_errors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read app errors" ON public.app_errors;
CREATE POLICY "Admins can read app errors" ON public.app_errors FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin') OR public.has_role((SELECT auth.uid()), 'owner'));
REVOKE INSERT, UPDATE, DELETE ON public.app_errors FROM anon, authenticated;

-- Keep 90 days. Called by report-error now and then; there is no pg_cron here.
CREATE OR REPLACE FUNCTION public.prune_app_errors()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.app_errors WHERE created_at < now() - interval '90 days';
$$;
REVOKE ALL ON FUNCTION public.prune_app_errors() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prune_app_errors() TO service_role;
