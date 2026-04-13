
-- Benchmark Library
CREATE TABLE public.benchmark_library (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid DEFAULT NULL,
  category text NOT NULL DEFAULT 'verse_insight',
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  scripture_refs text[] NOT NULL DEFAULT '{}',
  tags text[] NOT NULL DEFAULT '{}',
  is_system boolean NOT NULL DEFAULT false,
  confidence_score real NOT NULL DEFAULT 1.0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.benchmark_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view system benchmarks" ON public.benchmark_library FOR SELECT USING (is_system = true OR auth.uid() = user_id);
CREATE POLICY "Users can create their own benchmarks" ON public.benchmark_library FOR INSERT WITH CHECK (auth.uid() = user_id AND is_system = false);
CREATE POLICY "Users can update their own benchmarks" ON public.benchmark_library FOR UPDATE USING (auth.uid() = user_id AND is_system = false);
CREATE POLICY "Users can delete their own benchmarks" ON public.benchmark_library FOR DELETE USING (auth.uid() = user_id AND is_system = false);

CREATE INDEX idx_benchmark_category ON public.benchmark_library(category);
CREATE INDEX idx_benchmark_scripture ON public.benchmark_library USING GIN(scripture_refs);

-- Correction Memory
CREATE TABLE public.correction_memory (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  correction_type text NOT NULL DEFAULT 'general',
  correction_text text NOT NULL,
  context text,
  source_output_id uuid,
  source_type text,
  applied_count integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.correction_memory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own corrections" ON public.correction_memory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own corrections" ON public.correction_memory FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own corrections" ON public.correction_memory FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own corrections" ON public.correction_memory FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_correction_type ON public.correction_memory(correction_type);
CREATE INDEX idx_correction_active ON public.correction_memory(active);

-- Output Evaluations
CREATE TABLE public.output_evaluations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  output_type text NOT NULL DEFAULT 'sermon',
  output_id uuid,
  scores jsonb NOT NULL DEFAULT '{}',
  weaknesses text[] NOT NULL DEFAULT '{}',
  strengths text[] NOT NULL DEFAULT '{}',
  overall_score real NOT NULL DEFAULT 0,
  auto_evaluated boolean NOT NULL DEFAULT true,
  engine_versions jsonb NOT NULL DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.output_evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own evaluations" ON public.output_evaluations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own evaluations" ON public.output_evaluations FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_eval_output ON public.output_evaluations(output_type, output_id);
