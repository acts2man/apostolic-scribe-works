-- Voice distillation: a stored, verbatim extract of the passages in each sermon
-- where the preacher's voice is most concentrated.
--
-- WHY: the generation prompt currently ships every knowledge base entry WHOLE on
-- every cold run — for this owner, ~105,000 tokens written at 2x input ($0.85 a
-- run, every run). Most of that is expository stretches where any careful teacher
-- would sound similar. Voice lives in the openings, the turns from exposition to
-- declaration, the drumbeat repetition and the close.
--
-- This is extraction, NOT summarisation. The stored text is the preacher's own
-- words, copied exactly. A description of a voice ("diagnostic, drumbeat
-- repetition") makes the model write what it imagines that sounds like — which is
-- exactly why generate-direct deliberately excludes the preaching_mind labels.
--
-- The source `content` is never modified and never deleted. This column is purely
-- additive: if the experiment fails, drop the column and nothing is lost.
ALTER TABLE public.knowledge_base_entries
  ADD COLUMN IF NOT EXISTS voice_extract text,
  ADD COLUMN IF NOT EXISTS voice_extract_tokens integer,
  ADD COLUMN IF NOT EXISTS voice_extract_at timestamptz;

COMMENT ON COLUMN public.knowledge_base_entries.voice_extract IS
  'Verbatim voice-dense passages extracted from content. Never a summary. Null = not yet distilled.';
