-- Which writer drafts a sermon: 'standard' (Sonnet 5.5) or 'high' (Opus 5.5).
-- Chosen in the Message Builder beside Voice reference and stored on the
-- profile, like context_tier, so generate-direct can read it itself.
-- Credit prices per setting: supabase/functions/_shared/writing-complexity.ts.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS writing_complexity text NOT NULL DEFAULT 'standard';

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_writing_complexity_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_writing_complexity_check
  CHECK (writing_complexity IN ('standard', 'high'));

COMMENT ON COLUMN public.profiles.writing_complexity IS
  'Sermon writer: standard (Sonnet 5.5) | high (Opus 5.5). Sets credits per draft with context_tier (see _shared/writing-complexity.ts).';
