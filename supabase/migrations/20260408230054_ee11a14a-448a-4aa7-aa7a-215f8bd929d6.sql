-- Add prep_stage to sermons
ALTER TABLE public.sermons 
ADD COLUMN prep_stage text NOT NULL DEFAULT 'idea';

-- Create sermon_versions table
CREATE TABLE public.sermon_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sermon_id uuid NOT NULL REFERENCES public.sermons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  version_label text NOT NULL DEFAULT 'Draft',
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.sermon_versions ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own sermon versions"
ON public.sermon_versions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sermon versions"
ON public.sermon_versions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sermon versions"
ON public.sermon_versions FOR DELETE
USING (auth.uid() = user_id);