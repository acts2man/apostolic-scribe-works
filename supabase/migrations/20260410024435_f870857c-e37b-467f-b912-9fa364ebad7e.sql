
-- Voice feedback table: stores structured feedback on generated content
CREATE TABLE public.voice_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  sermon_id UUID REFERENCES public.sermons(id) ON DELETE SET NULL,
  feedback_type TEXT NOT NULL,
  target_section TEXT,
  selected_text TEXT,
  notes TEXT,
  tone_score INTEGER,
  cadence_score INTEGER,
  phrase_score INTEGER,
  structure_score INTEGER,
  altar_score INTEGER,
  overall_score INTEGER,
  processed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.voice_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own feedback" ON public.voice_feedback FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own feedback" ON public.voice_feedback FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own feedback" ON public.voice_feedback FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_voice_feedback_user ON public.voice_feedback(user_id);
CREATE INDEX idx_voice_feedback_type ON public.voice_feedback(feedback_type);

-- Voice preferences table: learned preferred/avoid patterns
CREATE TABLE public.voice_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  preference_type TEXT NOT NULL,
  content TEXT NOT NULL,
  is_preferred BOOLEAN NOT NULL DEFAULT true,
  strength REAL NOT NULL DEFAULT 0.5,
  source_feedback_ids UUID[] DEFAULT '{}',
  context TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.voice_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences" ON public.voice_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own preferences" ON public.voice_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own preferences" ON public.voice_preferences FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own preferences" ON public.voice_preferences FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_voice_preferences_user ON public.voice_preferences(user_id);
CREATE INDEX idx_voice_preferences_type ON public.voice_preferences(preference_type, is_preferred);

CREATE TRIGGER update_voice_preferences_updated_at
BEFORE UPDATE ON public.voice_preferences
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
