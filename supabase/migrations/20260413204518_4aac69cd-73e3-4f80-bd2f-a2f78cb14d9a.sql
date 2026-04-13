
ALTER TABLE public.benchmark_library
  ADD COLUMN IF NOT EXISTS sensitivity_level text NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS source_type text NOT NULL DEFAULT 'system_curated',
  ADD COLUMN IF NOT EXISTS applies_to_engines text[] NOT NULL DEFAULT '{}'::text[];
