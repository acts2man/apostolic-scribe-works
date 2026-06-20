-- Force PostgREST to reload its schema cache so the sermons.preaching_style
-- column (added in 20260620120100) is visible to the REST API.
--
-- Symptom this fixes: writes to sermons.preaching_style failing with
--   "Could not find the 'preaching_style' column of 'sermons' in the schema cache".
--
-- Lovable Cloud runs managed Supabase; its PostgREST listens on the `pgrst`
-- channel and reloads on this NOTIFY. Re-affirming the column COMMENT is DDL that
-- also fires Supabase's schema-watch event trigger — belt and suspenders. Takes
-- effect on the next deploy, when this migration runs and commits.

COMMENT ON COLUMN public.sermons.preaching_style IS
  'Preaching style this sermon was generated with (per-sermon override). NULL for legacy sermons.';

NOTIFY pgrst, 'reload schema';
