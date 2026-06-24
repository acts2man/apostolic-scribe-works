-- ============================================================================
-- Voice subsystem rework — PR 2: profile-level confidence for phrasebook_v2.
--
-- Additive, nullable. Written by the new analyze-voice phrasebook-extraction pass
-- to signal (sparse|emerging|moderate|strong) how much real phrase data exists,
-- so PR 3/4 generation can decide how heavily to lean on phrasebook_v2 vs the
-- structural labels. No behavior change for existing readers; the legacy
-- voice_profiles.phrasebook field is untouched.
-- ============================================================================

ALTER TABLE public.voice_profiles
  ADD COLUMN IF NOT EXISTS phrasebook_v2_confidence text;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- DOWN / ROLLBACK (manual — Supabase applies forward-only):
--   ALTER TABLE public.voice_profiles DROP COLUMN IF EXISTS phrasebook_v2_confidence;
--   NOTIFY pgrst, 'reload schema';
-- ============================================================================
