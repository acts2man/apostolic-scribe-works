CREATE TABLE public.study_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  note_type TEXT NOT NULL DEFAULT 'note',
  content TEXT DEFAULT '',
  highlighted_text TEXT DEFAULT '',
  highlight_color TEXT DEFAULT 'gold',
  source_verse TEXT,
  source_study_mode TEXT,
  source_study_id UUID,
  session_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.study_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own study notes"
  ON public.study_notes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own study notes"
  ON public.study_notes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own study notes"
  ON public.study_notes FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own study notes"
  ON public.study_notes FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_study_notes_user ON public.study_notes(user_id);
CREATE INDEX idx_study_notes_session ON public.study_notes(session_id);

CREATE TRIGGER update_study_notes_updated_at
  BEFORE UPDATE ON public.study_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();