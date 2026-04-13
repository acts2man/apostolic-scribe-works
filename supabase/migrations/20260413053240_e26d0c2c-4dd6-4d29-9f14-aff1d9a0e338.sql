-- Add new columns to correction_memory for engine-specific targeting
ALTER TABLE public.correction_memory 
  ADD COLUMN IF NOT EXISTS artifact_type text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS preferred_pattern text,
  ADD COLUMN IF NOT EXISTS applicable_engines text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS confidence_level real NOT NULL DEFAULT 0.8;

-- Index for efficient engine-specific queries
CREATE INDEX IF NOT EXISTS idx_correction_memory_engines ON public.correction_memory USING GIN(applicable_engines);
CREATE INDEX IF NOT EXISTS idx_correction_memory_active ON public.correction_memory (user_id, active) WHERE active = true;