-- Plan limits on sermon and study generation, enforced in the database.
--
-- Until now nothing enforced a plan. `subscriptions.sermon_generations_limit`
-- (3 for a new free account) was never compared with anything,
-- `sermon_generations_used` was never increased, `useSubscription().canGenerate()`
-- returned true for everyone, and no edge function read the plan. Every new
-- sign-up had unlimited sermon writing and studies.
--
-- Both sermons and studies start the same way: job-dispatcher inserts one row
-- into `ai_jobs`. A BEFORE INSERT trigger here is therefore the one place that
-- covers both, whatever function or client creates the job, and needs no edge
-- function redeploy. The raised message reaches the user through job-dispatcher
-- ("Failed to create job: <message>"), and the app strips that prefix.
--
-- Limits (change the numbers in plan_job_limit below):
--   free           sermon: 3 per rolling 30 days   study: 20 per day
--   pro / m_plus   sermon: 30 per day (safety cap)  study: 100 per day (safety cap)
--   owner / admin  no limit
-- Failed jobs never count, so a generation that breaks does not use up a turn.

CREATE OR REPLACE FUNCTION public.plan_job_limit(p_plan text, p_job_type text)
RETURNS TABLE (max_jobs integer, per_window interval)
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT * FROM (VALUES
    ('free',          'sermon', 3,   interval '30 days'),
    ('free',          'study',  20,  interval '1 day'),
    ('pro',           'sermon', 30,  interval '1 day'),
    ('pro',           'study',  100, interval '1 day'),
    ('minister_plus', 'sermon', 30,  interval '1 day'),
    ('minister_plus', 'study',  100, interval '1 day')
  ) AS t(plan, job_type, max_jobs, per_window)
  WHERE t.plan = coalesce(p_plan, 'free') AND t.job_type = p_job_type;
$$;

CREATE OR REPLACE FUNCTION public.enforce_ai_job_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_plan   text;
  v_max    integer;
  v_window interval;
  v_used   integer;
BEGIN
  IF NEW.user_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Owners and admins are never limited.
  IF EXISTS (
    SELECT 1 FROM public.user_roles r
    WHERE r.user_id = NEW.user_id AND r.role IN ('owner', 'admin')
  ) THEN
    RETURN NEW;
  END IF;

  SELECT s.plan INTO v_plan FROM public.subscriptions s WHERE s.user_id = NEW.user_id;
  v_plan := coalesce(v_plan, 'free');

  SELECT l.max_jobs, l.per_window INTO v_max, v_window
  FROM public.plan_job_limit(v_plan, NEW.job_type) l;

  IF v_max IS NULL THEN
    RETURN NEW;  -- a job type with no limit configured
  END IF;

  -- Serialise this user's job starts so two quick clicks cannot both slip under the limit.
  PERFORM pg_advisory_xact_lock(hashtext('ai_job_limit:' || NEW.user_id::text || ':' || NEW.job_type));

  SELECT count(*) INTO v_used
  FROM public.ai_jobs j
  WHERE j.user_id = NEW.user_id
    AND j.job_type = NEW.job_type
    AND j.status <> 'failed'
    AND j.created_at > now() - v_window;

  IF v_used >= v_max THEN
    IF v_plan = 'free' AND NEW.job_type = 'sermon' THEN
      RAISE EXCEPTION 'You have used your % free messages for this month. Upgrade to Pro for unlimited messages.', v_max
        USING ERRCODE = 'P0001';
    ELSIF v_plan = 'free' THEN
      RAISE EXCEPTION 'You have used today''s % free studies. Come back tomorrow, or upgrade to Pro for more.', v_max
        USING ERRCODE = 'P0001';
    ELSE
      RAISE EXCEPTION 'You have reached today''s limit of % for this. It resets within 24 hours.', v_max
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- Keep the account page honest: "used" is the count in the current window.
  IF NEW.job_type = 'sermon' THEN
    UPDATE public.subscriptions
       SET sermon_generations_used = v_used + 1,
           sermon_generations_limit = CASE WHEN v_plan = 'free' THEN v_max ELSE sermon_generations_limit END
     WHERE user_id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_ai_job_limit ON public.ai_jobs;
CREATE TRIGGER enforce_ai_job_limit
  BEFORE INSERT ON public.ai_jobs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_ai_job_limit();

-- Supports the count above.
CREATE INDEX IF NOT EXISTS ai_jobs_user_type_created_idx
  ON public.ai_jobs (user_id, job_type, created_at DESC);

-- Trigger functions are not meant to be called over the API.
REVOKE EXECUTE ON FUNCTION public.enforce_ai_job_limit() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.plan_job_limit(text, text) FROM PUBLIC, anon;
