-- 1. knowledge_base_entries.register
ALTER TABLE public.knowledge_base_entries
  ADD COLUMN IF NOT EXISTS register text;

-- 2. voice_directions
CREATE TABLE IF NOT EXISTS public.voice_directions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  direction_text        text NOT NULL,
  extracted_constraints jsonb,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.voice_directions TO authenticated;
GRANT ALL ON public.voice_directions TO service_role;

ALTER TABLE public.voice_directions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own voice directions" ON public.voice_directions;
CREATE POLICY "Users can view their own voice directions"
  ON public.voice_directions FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own voice directions" ON public.voice_directions;
CREATE POLICY "Users can create their own voice directions"
  ON public.voice_directions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own voice directions" ON public.voice_directions;
CREATE POLICY "Users can update their own voice directions"
  ON public.voice_directions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own voice directions" ON public.voice_directions;
CREATE POLICY "Users can delete their own voice directions"
  ON public.voice_directions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_voice_directions_user_id
  ON public.voice_directions(user_id);

DROP TRIGGER IF EXISTS update_voice_directions_updated_at ON public.voice_directions;
CREATE TRIGGER update_voice_directions_updated_at
  BEFORE UPDATE ON public.voice_directions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. phrasebook_v2
CREATE TABLE IF NOT EXISTS public.phrasebook_v2 (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phrase_text       text NOT NULL,
  function_category text NOT NULL,
  occurrence_count  integer NOT NULL DEFAULT 1,
  source_entry_ids  uuid[],
  confidence        text NOT NULL DEFAULT 'extracted',
  first_seen_at     timestamptz NOT NULL DEFAULT now(),
  last_seen_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, phrase_text, function_category)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.phrasebook_v2 TO authenticated;
GRANT ALL ON public.phrasebook_v2 TO service_role;

ALTER TABLE public.phrasebook_v2 ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own phrasebook v2" ON public.phrasebook_v2;
CREATE POLICY "Users can view their own phrasebook v2"
  ON public.phrasebook_v2 FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own phrasebook v2" ON public.phrasebook_v2;
CREATE POLICY "Users can create their own phrasebook v2"
  ON public.phrasebook_v2 FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own phrasebook v2" ON public.phrasebook_v2;
CREATE POLICY "Users can update their own phrasebook v2"
  ON public.phrasebook_v2 FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own phrasebook v2" ON public.phrasebook_v2;
CREATE POLICY "Users can delete their own phrasebook v2"
  ON public.phrasebook_v2 FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_phrasebook_v2_user_category
  ON public.phrasebook_v2(user_id, function_category);

-- 4. entry_sections
CREATE TABLE IF NOT EXISTS public.entry_sections (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id     uuid NOT NULL REFERENCES public.knowledge_base_entries(id) ON DELETE CASCADE,
  section_type text NOT NULL,
  start_offset integer NOT NULL,
  end_offset   integer NOT NULL,
  confidence   text NOT NULL DEFAULT 'inferred',
  created_at   timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.entry_sections TO authenticated;
GRANT ALL ON public.entry_sections TO service_role;

ALTER TABLE public.entry_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own entry sections" ON public.entry_sections;
CREATE POLICY "Users can view their own entry sections"
  ON public.entry_sections FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.knowledge_base_entries k
    WHERE k.id = entry_sections.entry_id AND k.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can create their own entry sections" ON public.entry_sections;
CREATE POLICY "Users can create their own entry sections"
  ON public.entry_sections FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.knowledge_base_entries k
    WHERE k.id = entry_sections.entry_id AND k.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can update their own entry sections" ON public.entry_sections;
CREATE POLICY "Users can update their own entry sections"
  ON public.entry_sections FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.knowledge_base_entries k
    WHERE k.id = entry_sections.entry_id AND k.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.knowledge_base_entries k
    WHERE k.id = entry_sections.entry_id AND k.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can delete their own entry sections" ON public.entry_sections;
CREATE POLICY "Users can delete their own entry sections"
  ON public.entry_sections FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.knowledge_base_entries k
    WHERE k.id = entry_sections.entry_id AND k.user_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS idx_entry_sections_entry_id
  ON public.entry_sections(entry_id);

NOTIFY pgrst, 'reload schema';