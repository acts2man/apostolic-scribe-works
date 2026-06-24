ALTER TABLE public.voice_profiles
  ADD COLUMN IF NOT EXISTS phrasebook_v2_confidence text;

NOTIFY pgrst, 'reload schema';