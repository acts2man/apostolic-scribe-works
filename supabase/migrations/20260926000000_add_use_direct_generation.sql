-- PR 5 — feature flag for the single-call "direct corpus" generation path.
--
-- Per-user boolean, default false. When true, job-worker.processSermonJob routes
-- the sermon build through the new generate-direct edge function (one writing call
-- + one verify-only doctrine call) instead of the existing three-call Pass 1/2/3
-- pipeline. Default false means every existing user keeps the current path with no
-- behavior change until the flag is explicitly turned on. If generate-direct fails
-- for any reason, job-worker falls back to the existing pipeline, so the flag never
-- makes a generation fail outright.
--
-- Reversible: ALTER TABLE public.voice_profiles DROP COLUMN IF EXISTS use_direct_generation;

ALTER TABLE public.voice_profiles
  ADD COLUMN IF NOT EXISTS use_direct_generation boolean NOT NULL DEFAULT false;
