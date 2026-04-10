-- Create voice_profiles table for deep preaching voice modeling
CREATE TABLE public.voice_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  
  -- Core identity
  core_identity JSONB NOT NULL DEFAULT '{}'::jsonb,
  
  -- Analysis layers (each stores rich structured data)
  structural_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  tone_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  cadence_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  phrasebook JSONB NOT NULL DEFAULT '{}'::jsonb,
  theme_map JSONB NOT NULL DEFAULT '{}'::jsonb,
  emotional_arc JSONB NOT NULL DEFAULT '{}'::jsonb,
  application_style JSONB NOT NULL DEFAULT '{}'::jsonb,
  altar_call_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  delivery_variation JSONB NOT NULL DEFAULT '{}'::jsonb,
  context_coverage JSONB NOT NULL DEFAULT '{}'::jsonb,
  
  -- Confidence system
  category_confidence JSONB NOT NULL DEFAULT '{
    "structural": "insufficient_evidence",
    "tone": "insufficient_evidence",
    "cadence": "insufficient_evidence",
    "phrase": "insufficient_evidence",
    "theological": "insufficient_evidence",
    "application": "insufficient_evidence",
    "altar_call": "insufficient_evidence",
    "context_coverage": "insufficient_evidence",
    "overall": "insufficient_evidence"
  }'::jsonb,
  overall_confidence INTEGER NOT NULL DEFAULT 0,
  confidence_stage TEXT NOT NULL DEFAULT 'insufficient_evidence',
  
  -- Tracking
  total_uploads_analyzed INTEGER NOT NULL DEFAULT 0,
  total_words_analyzed INTEGER NOT NULL DEFAULT 0,
  upload_guidance JSONB NOT NULL DEFAULT '[]'::jsonb,
  analysis_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.voice_profiles ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own voice profile"
  ON public.voice_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own voice profile"
  ON public.voice_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own voice profile"
  ON public.voice_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own voice profile"
  ON public.voice_profiles FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-update timestamp
CREATE TRIGGER update_voice_profiles_updated_at
  BEFORE UPDATE ON public.voice_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();