CREATE TABLE public.voice_gap_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  confrontation_gap TEXT NOT NULL DEFAULT 'absent',
  concept_dwelling_gap TEXT NOT NULL DEFAULT 'absent',
  contrast_gap TEXT NOT NULL DEFAULT 'absent',
  cadence_gap TEXT NOT NULL DEFAULT 'absent',
  pressure_build_gap TEXT NOT NULL DEFAULT 'absent',
  revelation_gap TEXT NOT NULL DEFAULT 'absent',
  structure_gap TEXT NOT NULL DEFAULT 'absent',
  application_gap TEXT NOT NULL DEFAULT 'absent',
  doctrinal_articulation_gap TEXT NOT NULL DEFAULT 'absent',
  gap_confidence_scores JSONB NOT NULL DEFAULT '{"confrontation":0,"concept_dwelling":0,"contrast":0,"cadence":0,"pressure_build":0,"revelation":0,"structure":0,"application":0,"doctrinal_articulation":0}'::jsonb,
  development_priority_order TEXT[] NOT NULL DEFAULT '{}'::text[],
  development_mode TEXT NOT NULL DEFAULT 'light',
  gap_signals JSONB NOT NULL DEFAULT '[]'::jsonb,
  enhancement_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_samples_analyzed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.voice_gap_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own voice gap profile"
  ON public.voice_gap_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own voice gap profile"
  ON public.voice_gap_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own voice gap profile"
  ON public.voice_gap_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own voice gap profile"
  ON public.voice_gap_profiles FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_voice_gap_profiles_updated_at
  BEFORE UPDATE ON public.voice_gap_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();