CREATE TABLE public.study_notes_v2 (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text,
  content text,
  source_type text NOT NULL DEFAULT 'manual',
  source_reference text,
  source_study_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.study_notes_v2 ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own study_notes_v2"
  ON public.study_notes_v2 FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own study_notes_v2"
  ON public.study_notes_v2 FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own study_notes_v2"
  ON public.study_notes_v2 FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own study_notes_v2"
  ON public.study_notes_v2 FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_study_notes_v2_user ON public.study_notes_v2(user_id, updated_at DESC);
CREATE INDEX idx_study_notes_v2_source ON public.study_notes_v2(user_id, source_type);

CREATE TRIGGER update_study_notes_v2_updated_at
  BEFORE UPDATE ON public.study_notes_v2
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();