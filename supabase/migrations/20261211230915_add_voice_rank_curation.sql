-- Voice-training curation: let the preacher choose which messages teach his voice.
--
-- Until now, when the corpus exceeded its token budget the code kept entries by
-- LENGTH, longest first. Longest is not best. The second user has 146 entries and
-- was already being trimmed, so his voice training has been whichever ten-or-so
-- of his messages happen to be longest — chosen by nobody, and he was never told.
--
-- voice_rank is the preacher's own ordering: 1 = most representative of his voice.
-- NULL = not selected for voice training, used only if budget remains.
ALTER TABLE public.knowledge_base_entries
  ADD COLUMN IF NOT EXISTS voice_rank integer;

COMMENT ON COLUMN public.knowledge_base_entries.voice_rank IS
  'Preacher-curated voice-training order, 1 = best exemplar. NULL = not selected. Capped at 10 per user.';

-- Enforce the cap in the database, not only in the UI. A client-side limit is a
-- suggestion; this is the thing that actually holds, including for anything that
-- writes through the API directly.
CREATE UNIQUE INDEX IF NOT EXISTS kb_voice_rank_unique_per_user
  ON public.knowledge_base_entries (user_id, voice_rank)
  WHERE voice_rank IS NOT NULL;

ALTER TABLE public.knowledge_base_entries
  DROP CONSTRAINT IF EXISTS kb_voice_rank_range;
ALTER TABLE public.knowledge_base_entries
  ADD CONSTRAINT kb_voice_rank_range
  CHECK (voice_rank IS NULL OR (voice_rank >= 1 AND voice_rank <= 10));

-- Seed the owner's ten, newest first, so the tiers are testable immediately.
-- This is a starting order he can change, not a judgement about which are best.
WITH ranked AS (
  SELECT id, row_number() OVER (ORDER BY created_at DESC) AS rn
  FROM public.knowledge_base_entries
  WHERE user_id = '69558ec4-5821-4f48-8f80-a28cc57f7a58'
    AND content IS NOT NULL AND length(trim(content)) > 0
)
UPDATE public.knowledge_base_entries k
SET voice_rank = r.rn
FROM ranked r
WHERE k.id = r.id AND r.rn <= 10 AND k.voice_rank IS NULL;
