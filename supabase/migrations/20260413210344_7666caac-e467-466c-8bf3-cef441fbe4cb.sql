-- Create adaptive_profiles table
CREATE TABLE public.adaptive_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  
  -- Domain profiles (JSONB for flexibility)
  role_profile JSONB NOT NULL DEFAULT '{"primary_role": "general", "secondary_roles": [], "confidence": 0.5}'::jsonb,
  input_preference_profile JSONB NOT NULL DEFAULT '{"preferred_start": "topic", "frequency": {}, "confidence": 0.3}'::jsonb,
  preaching_mind_profile JSONB NOT NULL DEFAULT '{"entry_pattern": null, "revelation_style": null, "concept_expansion_style": null, "interpretive_habits": [], "application_logic": null, "governing_frameworks": [], "intensity_curve": null, "transition_style": null, "closing_style": null, "confidence": 0.0}'::jsonb,
  study_profile JSONB NOT NULL DEFAULT '{"depth": "simple", "preferred_modes": [], "frequency": {}, "confidence": 0.3}'::jsonb,
  message_build_profile JSONB NOT NULL DEFAULT '{"preferred_output_type": "full_sermon", "preferred_length": "medium", "structure_freedom": 0.5, "confidence": 0.3}'::jsonb,
  doctrinal_sensitivity_profile JSONB NOT NULL DEFAULT '{"strictness": "standard", "sensitive_verse_interactions": 0, "review_override_count": 0, "confidence": 0.5}'::jsonb,
  formation_profile JSONB NOT NULL DEFAULT '{"consistency": 0, "depth": 0, "engagement": 0, "discipline": 0, "scripture_interaction": 0, "growth_trajectory": "unknown", "confidence": 0.0}'::jsonb,
  correction_preference_profile JSONB NOT NULL DEFAULT '{"repeated_rejections": [], "repeated_approvals": [], "preferred_patterns": [], "avoided_patterns": [], "confidence": 0.0}'::jsonb,
  
  -- Confidence scores per domain
  confidence_scores JSONB NOT NULL DEFAULT '{"role": 0.5, "input_preference": 0.3, "preaching_mind": 0.0, "study": 0.3, "message_build": 0.3, "doctrinal_sensitivity": 0.5, "formation": 0.0, "correction": 0.0, "overall": 0.2}'::jsonb,
  
  -- Template & versioning
  starter_template TEXT DEFAULT NULL,
  profile_version INTEGER NOT NULL DEFAULT 1,
  total_interactions INTEGER NOT NULL DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.adaptive_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own adaptive profile"
  ON public.adaptive_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own adaptive profile"
  ON public.adaptive_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own adaptive profile"
  ON public.adaptive_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own adaptive profile"
  ON public.adaptive_profiles FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-update timestamp
CREATE TRIGGER update_adaptive_profiles_updated_at
  BEFORE UPDATE ON public.adaptive_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();