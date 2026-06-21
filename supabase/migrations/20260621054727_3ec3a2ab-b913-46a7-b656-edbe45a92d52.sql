-- 1. Ensure all profile columns exist
ALTER TABLE public.victory_profiles
  ADD COLUMN IF NOT EXISTS battle_areas       text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS recurring_patterns jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS growth_areas       text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS identity_themes    text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS trigger_patterns   jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS scripture_history  jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS prayer_focuses     jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS disciplines        text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS pain_points        text[] NOT NULL DEFAULT '{}';

-- 2. Create PIN table (service-role only; edge functions handle PIN verify/set)
CREATE TABLE IF NOT EXISTS public.victory_pin_credentials (
  user_id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_hash        text NOT NULL,
  pin_salt        text NOT NULL,
  iterations      integer NOT NULL DEFAULT 100000,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.victory_pin_credentials FROM anon, authenticated;
GRANT ALL ON public.victory_pin_credentials TO service_role;

ALTER TABLE public.victory_pin_credentials ENABLE ROW LEVEL SECURITY;

-- No policies: only service_role (which bypasses RLS) can touch this table.

DROP TRIGGER IF EXISTS update_victory_pin_credentials_updated_at ON public.victory_pin_credentials;
CREATE TRIGGER update_victory_pin_credentials_updated_at
  BEFORE UPDATE ON public.victory_pin_credentials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Clear the old exposed hash from profiles
UPDATE public.profiles SET victory_pin_hash = NULL WHERE victory_pin_hash IS NOT NULL;

-- 4. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';