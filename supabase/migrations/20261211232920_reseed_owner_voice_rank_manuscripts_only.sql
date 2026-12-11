-- Re-seed the owner's ten voice-training messages.
--
-- The first seed (20261211230915) ordered by created_at DESC, and recency picked
-- up short teaching notes rather than preached manuscripts: "Context Style"
-- (1,746 chars), "How the Bible Was Constructed" (2,269), "Father Son Dichotomy"
-- (4,252) and "Church History and Baptism" (6,191) took ranks 1-4. Because the
-- budget fills in rank order, those four landed in EVERY tier and pushed real
-- sermons out — the quick tier came out as four doctrinal notes plus one sermon,
-- which teaches the engine how he explains a doctrine, not how he preaches.
--
-- This seeds only substantial manuscripts (>= 9,500 chars).
--
-- SUPERSEDED, same day, by 20261211233104: length is a poor proxy for voice, and
-- that migration replaces it with a scored selection (score_voice_corpus). This
-- file is kept because it ran against the live database and the history should
-- say what actually happened. Re-running it would overwrite a scored selection
-- with a length-based one, so do not re-run it on its own.
UPDATE public.knowledge_base_entries
SET voice_rank = NULL
WHERE user_id = '69558ec4-5821-4f48-8f80-a28cc57f7a58'
  AND voice_rank IS NOT NULL;

WITH manuscripts AS (
  SELECT id, length(content) AS chars
  FROM public.knowledge_base_entries
  WHERE user_id = '69558ec4-5821-4f48-8f80-a28cc57f7a58'
    AND content IS NOT NULL
    AND length(content) >= 9500
  ORDER BY created_at DESC
  LIMIT 10
), ordered AS (
  SELECT id, row_number() OVER (ORDER BY chars ASC) AS rn
  FROM manuscripts
)
UPDATE public.knowledge_base_entries k
SET voice_rank = o.rn
FROM ordered o
WHERE k.id = o.id;
