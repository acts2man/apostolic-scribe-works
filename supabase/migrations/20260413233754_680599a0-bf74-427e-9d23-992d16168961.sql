
CREATE TABLE public.system_audits (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  output_id uuid,
  output_type text NOT NULL DEFAULT 'sermon',
  audit_categories jsonb NOT NULL DEFAULT '{}'::jsonb,
  critical_failures text[] NOT NULL DEFAULT '{}'::text[],
  root_causes jsonb NOT NULL DEFAULT '{}'::jsonb,
  verdict jsonb NOT NULL DEFAULT '{"fidelity_score":0,"voice_similarity":0,"structural_accuracy":0,"depth_accuracy":0,"cadence_authenticity":0}'::jsonb,
  engines_executed text[] NOT NULL DEFAULT '{}'::text[],
  engines_skipped text[] NOT NULL DEFAULT '{}'::text[],
  raw_output_snapshot text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.system_audits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own audits"
  ON public.system_audits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own audits"
  ON public.system_audits FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own audits"
  ON public.system_audits FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_system_audits_user ON public.system_audits(user_id);
CREATE INDEX idx_system_audits_output ON public.system_audits(output_id);
