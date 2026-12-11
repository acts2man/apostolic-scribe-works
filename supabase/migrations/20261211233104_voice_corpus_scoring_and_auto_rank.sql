-- "Choose for me": score every message for how much of the preacher's OWN voice
-- it carries, and select the ten strongest for voice training.
--
-- Why scoring and not length: length was the old implicit rule and it is wrong
-- twice over. A 25,000-char transcribed teaching session is long and flat; a
-- 10,000-char preached manuscript is short and dense with his voice. Length also
-- interacts badly with the token budget — ranking by length hands the budget the
-- fewest, longest documents.
--
-- Why in SQL and not an AI call: every signal below is countable, so a scored
-- ranking costs nothing, runs instantly, is identical every time it runs, and can
-- be shown to the preacher as numbers he can check. An AI judge would cost money
-- per run and could not be audited.
--
-- The components, each measured as DENSITY per 1,000 characters so that a long
-- document cannot win on bulk alone, and each capped so one unusual signal cannot
-- dominate:
--
--   own_phrases  his own phrasebook_v2 phrases, extracted from his own corpus.
--                The strongest signal available, because it is literally his
--                language rather than a generic marker. Weighted highest.
--   breath       "..." pause marks. CLAUDE.md: ellipses are his breath pauses in
--                manuscript format, so they separate a DELIVERED manuscript from
--                notes and outlines.
--   address      second person and direct congregation engagement.
--   authority    declarative authority ("this is what", "I'm telling you"), the
--                opposite of the hedged "we tend to" register his voice rejects.
--   scripture    verse-reference density.
--   altar        altar-call / response language — present in a preached message,
--                absent from a study note.
--   whole        a saturating length term: enough to be a complete message, with
--                no further credit past ~15,000 chars.
--
-- Measured on the owner's 25 entries, this separated cleanly without being told
-- which was which: preached manuscripts scored 3.60-5.10, mixed material
-- 2.00-3.59, and the four study notes above landed at the very bottom
-- (0.60, 0.76, 1.11, 1.68).
--
-- Scores are advisory. rank_voice_corpus() writes them into voice_rank, and the
-- preacher can reorder or replace any of the ten afterwards.

CREATE OR REPLACE FUNCTION public.score_voice_corpus(p_user_id uuid)
RETURNS TABLE (
  id uuid,
  title text,
  chars integer,
  score numeric,
  components jsonb
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH entries AS (
    SELECT k.id, k.title, k.content, length(k.content) AS chars,
           lower(k.content) AS lc
    FROM public.knowledge_base_entries k
    WHERE k.user_id = p_user_id
      AND k.content IS NOT NULL
      AND length(trim(k.content)) > 0
  ),
  -- Occurrences of the preacher's own phrasebook phrases. Counted by substring
  -- replacement rather than regex so a phrase containing regex metacharacters
  -- cannot change the meaning of the match.
  own AS (
    SELECT e.id,
           COALESCE(SUM(
             (length(e.lc) - length(replace(e.lc, lower(p.phrase_text), '')))
               / GREATEST(length(p.phrase_text), 1)
           ), 0) AS hits
    FROM entries e
    LEFT JOIN public.phrasebook_v2 p
      ON p.user_id = p_user_id
     AND length(trim(COALESCE(p.phrase_text, ''))) > 2
    GROUP BY e.id
  ),
  raw AS (
    SELECT
      e.id, e.title, e.chars,
      GREATEST(e.chars, 1)::numeric / 1000 AS kchars,
      o.hits::numeric AS own_hits,
      regexp_count(e.content, '\.\.\.|…')::numeric AS breath_hits,
      regexp_count(e.lc, '\y(you|your|yourself|somebody|listen|watch this|are you with me|i want you to see)\y')::numeric AS address_hits,
      regexp_count(e.lc, '(this is what|that''s why|i''m telling you|i am telling you|thus saith|the bible says|here''s the law|here is the law)')::numeric AS authority_hits,
      regexp_count(e.content, '\y[1-3]?\s?[A-Z][a-z]+\.?\s+\d{1,3}:\d{1,3}')::numeric AS scripture_hits,
      regexp_count(e.lc, '(altar|lift your hands|come to the front|pray with me|right now where you|receive the holy ghost|repent)')::numeric AS altar_hits
    FROM entries e
    JOIN own o ON o.id = e.id
  ),
  dens AS (
    SELECT
      r.id, r.title, r.chars,
      -- Each density is capped. The caps are set near the top of the observed
      -- range so a genuinely dense manuscript reaches the cap and an outlier
      -- (one paragraph repeating "you" forty times) cannot exceed it.
      LEAST(r.own_hits      / r.kchars, 4.0) AS d_own,
      LEAST(r.breath_hits   / r.kchars, 6.0) AS d_breath,
      LEAST(r.address_hits  / r.kchars, 25.0) AS d_address,
      LEAST(r.authority_hits/ r.kchars, 3.0) AS d_authority,
      LEAST(r.scripture_hits/ r.kchars, 3.0) AS d_scripture,
      LEAST(r.altar_hits    / r.kchars, 2.0) AS d_altar,
      -- Saturating completeness: 0 at 0 chars, ~1 at 15,000+.
      LEAST(r.chars::numeric / 15000, 1.0) AS d_whole
    FROM raw r
  )
  SELECT
    d.id,
    d.title,
    d.chars,
    ROUND(
      3.0 * (d.d_own       / 4.0) +
      1.5 * (d.d_breath    / 6.0) +
      1.5 * (d.d_address   / 25.0) +
      1.5 * (d.d_authority / 3.0) +
      1.0 * (d.d_scripture / 3.0) +
      1.0 * (d.d_altar     / 2.0) +
      2.0 * d.d_whole
    , 4) AS score,
    jsonb_build_object(
      'own_phrases', ROUND(d.d_own, 3),
      'breath',      ROUND(d.d_breath, 3),
      'address',     ROUND(d.d_address, 3),
      'authority',   ROUND(d.d_authority, 3),
      'scripture',   ROUND(d.d_scripture, 3),
      'altar',       ROUND(d.d_altar, 3),
      'whole',       ROUND(d.d_whole, 3)
    ) AS components
  FROM dens d
  ORDER BY score DESC, d.chars DESC;
$$;

-- Assign voice_rank 1..10 to the caller's ten highest-scoring messages.
--
-- Deliberately takes NO user id: it always acts on auth.uid(). The match_*
-- functions in this database had to be retrofitted after an omitted id let them
-- read every user's rows, so this one is written without the hole to begin with.
CREATE OR REPLACE FUNCTION public.rank_voice_corpus()
RETURNS TABLE (
  id uuid,
  title text,
  chars integer,
  score numeric,
  voice_rank integer
)
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'rank_voice_corpus() requires an authenticated caller';
  END IF;

  -- Clear the existing selection first. The unique index on
  -- (user_id, voice_rank) would otherwise collide while renumbering.
  UPDATE public.knowledge_base_entries k
  SET voice_rank = NULL
  WHERE k.user_id = v_user AND k.voice_rank IS NOT NULL;

  RETURN QUERY
  WITH chosen AS (
    SELECT s.id, s.score, row_number() OVER (ORDER BY s.score DESC, s.chars DESC) AS rn
    FROM public.score_voice_corpus(v_user) s
    LIMIT 10
  ), applied AS (
    UPDATE public.knowledge_base_entries k
    SET voice_rank = c.rn
    FROM chosen c
    WHERE k.id = c.id AND k.user_id = v_user
    RETURNING k.id, k.title, length(k.content) AS chars, k.voice_rank
  )
  SELECT a.id, a.title, a.chars, c.score, a.voice_rank
  FROM applied a JOIN chosen c ON c.id = a.id
  ORDER BY a.voice_rank;
END;
$$;

-- SECURITY INVOKER: both functions run as the caller, so RLS on
-- knowledge_base_entries is what scopes them. Granting to authenticated only —
-- not PUBLIC, not anon — because an unauthenticated caller has nothing to rank.
REVOKE ALL ON FUNCTION public.score_voice_corpus(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rank_voice_corpus() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.score_voice_corpus(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rank_voice_corpus() TO authenticated, service_role;
