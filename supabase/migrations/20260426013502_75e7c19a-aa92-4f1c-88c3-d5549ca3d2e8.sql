
-- victory_profiles: deep "who you are" profile
CREATE TABLE public.victory_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  background_summary text,
  spiritual_journey text,
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  weakness_areas jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_season text,
  life_themes jsonb NOT NULL DEFAULT '[]'::jsonb,
  baptized_in_jesus_name boolean,
  filled_with_holy_ghost boolean,
  church_connected boolean,
  church_name text,
  profile_depth integer NOT NULL DEFAULT 0,
  raw_context text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own victory profile"
  ON public.victory_profiles FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own victory profile"
  ON public.victory_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own victory profile"
  ON public.victory_profiles FOR UPDATE
  USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own victory profile"
  ON public.victory_profiles FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_victory_profiles_updated_at
  BEFORE UPDATE ON public.victory_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- victory_entries: every interaction that teaches the system
CREATE TABLE public.victory_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entry_type text NOT NULL,
  content text NOT NULL,
  ai_response text,
  scriptures_given jsonb NOT NULL DEFAULT '[]'::jsonb,
  battle_area text,
  sentiment text,
  profile_updated boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own victory entries"
  ON public.victory_entries FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own victory entries"
  ON public.victory_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own victory entries"
  ON public.victory_entries FOR UPDATE
  USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own victory entries"
  ON public.victory_entries FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_victory_entries_user_created
  ON public.victory_entries (user_id, created_at DESC);

-- Extend existing victory_battles with new fields
ALTER TABLE public.victory_battles
  ADD COLUMN IF NOT EXISTS battle_name text,
  ADD COLUMN IF NOT EXISTS battle_area text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS scriptures jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pathway_id text,
  ADD COLUMN IF NOT EXISTS breakthrough_notes text;

-- victory_teachings: personalized teachings history
CREATE TABLE public.victory_teachings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  trigger_phrase text,
  teaching_area text,
  scriptures jsonb NOT NULL DEFAULT '[]'::jsonb,
  doctrine_notes text,
  application text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_teachings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own victory teachings"
  ON public.victory_teachings FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own victory teachings"
  ON public.victory_teachings FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own victory teachings"
  ON public.victory_teachings FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_victory_teachings_user_created
  ON public.victory_teachings (user_id, created_at DESC);
