
ALTER TABLE public.victory_profiles
  ADD COLUMN IF NOT EXISTS battle_areas text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS growth_areas text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS identity_themes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS pain_points text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS disciplines text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS recurring_patterns text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS trigger_patterns text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS scripture_history text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS prayer_focuses text[] NOT NULL DEFAULT '{}';

NOTIFY pgrst, 'reload schema';
