-- Phase 1 (Preaching Styles): formalize profiles.preaching_style as the canonical
-- cognitive preaching-style selector. Clear legacy free-text "tone" values that are
-- not real styles, then constrain to the six v1 styles. Default stays NULL so a new
-- user is prompted to choose (during onboarding or at first message build).

UPDATE public.profiles
SET preaching_style = NULL
WHERE preaching_style IS NOT NULL
  AND preaching_style NOT IN
    ('revelatory', 'topical', 'narrative', 'teaching', 'prophetic', 'evangelistic');

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_preaching_style_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_preaching_style_check
  CHECK (
    preaching_style IS NULL OR preaching_style IN
      ('revelatory', 'topical', 'narrative', 'teaching', 'prophetic', 'evangelistic')
  );

COMMENT ON COLUMN public.profiles.preaching_style IS
  'Default cognitive preaching style (revelatory|topical|narrative|teaching|prophetic|evangelistic). NULL = not yet chosen.';
