CREATE TABLE public.study_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  study_mode TEXT NOT NULL DEFAULT 'verse',
  output_style TEXT NOT NULL DEFAULT 'simple',
  input_text TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Untitled Study',
  results JSONB NOT NULL DEFAULT '{}'::jsonb,
  scripture_refs TEXT[] NOT NULL DEFAULT '{}'::text[],
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.study_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own studies"
ON public.study_entries FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own studies"
ON public.study_entries FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own studies"
ON public.study_entries FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own studies"
ON public.study_entries FOR DELETE
USING (auth.uid() = user_id);

CREATE TRIGGER update_study_entries_updated_at
BEFORE UPDATE ON public.study_entries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();