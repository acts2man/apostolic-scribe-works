-- Phase 1 (Preaching Styles): per-sermon style override persistence. Nullable —
-- sermons generated before this feature have NULL. Same allowed values as
-- profiles.preaching_style.

ALTER TABLE public.sermons
  ADD COLUMN IF NOT EXISTS preaching_style TEXT;

ALTER TABLE public.sermons
  DROP CONSTRAINT IF EXISTS sermons_preaching_style_check;

ALTER TABLE public.sermons
  ADD CONSTRAINT sermons_preaching_style_check
  CHECK (
    preaching_style IS NULL OR preaching_style IN
      ('revelatory', 'topical', 'narrative', 'teaching', 'prophetic', 'evangelistic')
  );

COMMENT ON COLUMN public.sermons.preaching_style IS
  'Preaching style this sermon was generated with (per-sermon override). NULL for legacy sermons.';
