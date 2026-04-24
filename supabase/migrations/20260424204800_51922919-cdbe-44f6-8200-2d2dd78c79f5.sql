
-- ============================================
-- TABLE 1: ai_jobs
-- ============================================
CREATE TABLE public.ai_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  job_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  input_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own ai_jobs"
  ON public.ai_jobs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ai_jobs"
  ON public.ai_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ai_jobs"
  ON public.ai_jobs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ai_jobs"
  ON public.ai_jobs FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_ai_jobs_updated_at
  BEFORE UPDATE ON public.ai_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_ai_jobs_user_id ON public.ai_jobs(user_id);
CREATE INDEX idx_ai_jobs_status ON public.ai_jobs(status);

-- ============================================
-- TABLE 2: ai_job_sections
-- ============================================
CREATE TABLE public.ai_job_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES public.ai_jobs(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users NOT NULL,
  section_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  content jsonb,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_job_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own ai_job_sections"
  ON public.ai_job_sections FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ai_job_sections"
  ON public.ai_job_sections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ai_job_sections"
  ON public.ai_job_sections FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ai_job_sections"
  ON public.ai_job_sections FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_ai_job_sections_updated_at
  BEFORE UPDATE ON public.ai_job_sections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_ai_job_sections_job_id ON public.ai_job_sections(job_id);
CREATE INDEX idx_ai_job_sections_user_id ON public.ai_job_sections(user_id);

-- ============================================
-- TABLE 3: study_results
-- ============================================
CREATE TABLE public.study_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES public.ai_jobs(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users NOT NULL,
  scripture text,
  study_mode text,
  title text,
  prior_analysis jsonb,
  commentary text,
  greek_hebrew jsonb,
  cross_references jsonb,
  doctrinal jsonb,
  topical_chains jsonb,
  governing_truth text,
  sensitivity text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.study_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own study_results"
  ON public.study_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own study_results"
  ON public.study_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own study_results"
  ON public.study_results FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own study_results"
  ON public.study_results FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_study_results_updated_at
  BEFORE UPDATE ON public.study_results
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_study_results_job_id ON public.study_results(job_id);
CREATE INDEX idx_study_results_user_id ON public.study_results(user_id);

-- ============================================
-- TABLE 4: sermon_results
-- ============================================
CREATE TABLE public.sermon_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES public.ai_jobs(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users NOT NULL,
  scripture text,
  topic text,
  title text,
  full_manuscript text,
  opening text,
  context_section text,
  tension text,
  revelation text,
  application text,
  prophetic_build text,
  altar_call text,
  source text DEFAULT 'message_builder',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sermon_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sermon_results"
  ON public.sermon_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own sermon_results"
  ON public.sermon_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sermon_results"
  ON public.sermon_results FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sermon_results"
  ON public.sermon_results FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_sermon_results_updated_at
  BEFORE UPDATE ON public.sermon_results
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_sermon_results_job_id ON public.sermon_results(job_id);
CREATE INDEX idx_sermon_results_user_id ON public.sermon_results(user_id);

-- ============================================
-- REALTIME — set REPLICA IDENTITY FULL and add to publication
-- ============================================
ALTER TABLE public.ai_jobs REPLICA IDENTITY FULL;
ALTER TABLE public.ai_job_sections REPLICA IDENTITY FULL;
ALTER TABLE public.study_results REPLICA IDENTITY FULL;
ALTER TABLE public.sermon_results REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_jobs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_job_sections;
ALTER PUBLICATION supabase_realtime ADD TABLE public.study_results;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sermon_results;
