CREATE TABLE public.voice_evaluations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  sermon_id UUID REFERENCES public.sermons(id) ON DELETE CASCADE,
  evaluation_type TEXT NOT NULL DEFAULT 'scorecard',
  overall_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  section_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  non_native_phrases TEXT[] DEFAULT '{}'::text[],
  confidence_warnings TEXT[] DEFAULT '{}'::text[],
  traits_used TEXT[] DEFAULT '{}'::text[],
  traits_missing TEXT[] DEFAULT '{}'::text[],
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.voice_evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own evaluations"
  ON public.voice_evaluations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own evaluations"
  ON public.voice_evaluations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own evaluations"
  ON public.voice_evaluations FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_voice_evaluations_user_created ON public.voice_evaluations(user_id, created_at DESC);
CREATE INDEX idx_voice_evaluations_sermon ON public.voice_evaluations(sermon_id);