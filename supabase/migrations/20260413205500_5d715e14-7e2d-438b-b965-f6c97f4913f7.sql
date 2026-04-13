ALTER TABLE public.correction_memory
  ADD COLUMN IF NOT EXISTS source_feature text,
  ADD COLUMN IF NOT EXISTS related_scripture_refs text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS benchmark_link uuid,
  ADD COLUMN IF NOT EXISTS is_approval boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS original_output text,
  ADD COLUMN IF NOT EXISTS revised_output text;