-- Account deletion: remove every row a user owns in public.*.
--
-- Called only by the `delete-account` edge function (service role), after it has
-- checked the caller, cancelled any Stripe subscription and removed the user's
-- storage files. The function then deletes the auth user itself.
--
-- Why not rely on ON DELETE CASCADE: most public tables have no foreign key to
-- auth.users at all, and four (ai_jobs, ai_job_sections, sermon_results,
-- study_results) have NO ACTION, which would block deleting the auth user.
--
-- The table list is read from the catalog (every public base table with a uuid
-- `user_id` column), so a table added later is covered without editing this.
-- Tables that reference each other are handled by repeating passes until a pass
-- removes everything it can. ai_usage_events keeps its rows with user_id set to
-- NULL (its foreign key already says ON DELETE SET NULL): cost history stays,
-- the person does not.

CREATE OR REPLACE FUNCTION public.delete_user_data(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  t           text;
  n           bigint;
  remaining   text[];
  failed      text[];
  pass        int := 0;
  deleted     jsonb := '{}'::jsonb;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'delete_user_data: user id is required';
  END IF;

  UPDATE public.ai_usage_events SET user_id = NULL WHERE user_id = p_user_id;

  SELECT array_agg(c.table_name::text ORDER BY c.table_name)
    INTO remaining
    FROM information_schema.columns c
    JOIN information_schema.tables tb
      ON tb.table_schema = c.table_schema AND tb.table_name = c.table_name
   WHERE c.table_schema = 'public'
     AND c.column_name = 'user_id'
     AND c.data_type = 'uuid'
     AND tb.table_type = 'BASE TABLE'
     AND c.table_name <> 'ai_usage_events';

  WHILE remaining IS NOT NULL AND array_length(remaining, 1) > 0 AND pass < 10 LOOP
    pass := pass + 1;
    failed := ARRAY[]::text[];
    FOREACH t IN ARRAY remaining LOOP
      BEGIN
        EXECUTE format('DELETE FROM public.%I WHERE user_id = $1', t) USING p_user_id;
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN
          deleted := deleted || jsonb_build_object(t, COALESCE((deleted ->> t)::bigint, 0) + n);
        END IF;
      EXCEPTION WHEN foreign_key_violation THEN
        failed := failed || t;   -- another table still points at these rows; try again next pass
      END;
    END LOOP;
    IF failed = remaining THEN
      RAISE EXCEPTION 'delete_user_data: could not delete from % (foreign keys)', failed;
    END IF;
    remaining := failed;
  END LOOP;

  RETURN deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_user_data(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_user_data(uuid) TO service_role;
