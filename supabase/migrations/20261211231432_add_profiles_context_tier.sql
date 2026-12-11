-- How much of the preacher's own corpus goes in front of the engine on a build.
-- This is the cold-cost control: quick ~$0.22, standard ~$0.38, full ~$0.50 per
-- cold generation. Stored on the profile so it is chosen once, not per message,
-- and still overridable per message in the builder.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS context_tier text NOT NULL DEFAULT 'standard';

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_context_tier_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_context_tier_check
  CHECK (context_tier IN ('quick', 'standard', 'full'));

COMMENT ON COLUMN public.profiles.context_tier IS
  'Default context depth for sermon generation: quick | standard | full. Caps cold cost (see _shared/corpus.ts TIER_TOKEN_BUDGET).';
