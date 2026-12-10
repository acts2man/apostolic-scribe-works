-- ─────────────────────────────────────────────────────────────────────────────
-- Scope the pgvector match functions to the caller.
--
-- Supersedes 20261210020000, which was wrong in both directions.
--
-- The hole: all three are SECURITY DEFINER, so RLS does not apply inside them,
-- and each filtered with
--
--     AND (p_user_id IS NULL OR <t>.user_id = p_user_id)
--
-- where p_user_id DEFAULTS TO NULL. Called with no id, the filter disappeared
-- and the function returned every row for every user — the whole sermon corpus,
-- and every user's Victory check-ins and private notes.
--
-- Why revoking EXECUTE was not the fix:
--
--   1. It would not have closed anything. These functions also carry a grant to
--      PUBLIC (proacl shows a leading "=X/postgres"), which covers every role.
--      Revoking anon and authenticated leaves PUBLIC in place, so the exposure
--      survives while a grant query looks clean.
--
--   2. It would have broken real features, silently. generate-sermon and
--      context-interpreter build their client from the ANON key plus the
--      caller's Authorization header, so they execute as `authenticated`, not
--      as the service role. Both treat a failed search as "no matches", so
--      sermon generation would have quietly lost its search of the preacher's
--      own library, and the Victory companion its use of past check-ins, with
--      no error anywhere.
--
-- The filter is the right place to fix it, because it holds however the
-- function is reached:
--
--     <t>.user_id = COALESCE(auth.uid(), p_user_id)
--
--   * A signed-in caller is pinned to their own rows. Passing someone else's
--     id no longer does anything — which the old filter allowed, since
--     SECURITY DEFINER meant RLS never checked it.
--   * The service role has no JWT, so auth.uid() is NULL and p_user_id is used.
--     Backend callers keep working and must still say whose data they want.
--   * An anonymous caller with no id matches user_id = NULL, so no rows. The
--     unsafe default is now the safe one.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.match_knowledge_base(
  query_embedding extensions.vector(768),
  match_threshold float DEFAULT 0.3,
  match_count int DEFAULT 5,
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  content text,
  tags text[],
  scripture_refs text[],
  tone text,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    kbe.id,
    kbe.title,
    kbe.content,
    kbe.tags,
    kbe.scripture_refs,
    kbe.tone,
    1 - (kbe.embedding <=> query_embedding) AS similarity
  FROM public.knowledge_base_entries kbe
  WHERE kbe.embedding IS NOT NULL
    AND kbe.user_id = COALESCE(auth.uid(), p_user_id)
    AND 1 - (kbe.embedding <=> query_embedding) > match_threshold
  ORDER BY kbe.embedding <=> query_embedding
  LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION public.match_victory_knowledge_base(
  query_embedding extensions.vector(768),
  match_threshold float DEFAULT 0.3,
  match_count int DEFAULT 5,
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  content text,
  category text,
  tags text[],
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    vkb.id,
    vkb.title,
    vkb.content,
    vkb.category,
    vkb.tags,
    1 - (vkb.embedding <=> query_embedding) AS similarity
  FROM public.victory_knowledge_base vkb
  WHERE vkb.embedding IS NOT NULL
    AND vkb.user_id = COALESCE(auth.uid(), p_user_id)
    AND 1 - (vkb.embedding <=> query_embedding) > match_threshold
  ORDER BY vkb.embedding <=> query_embedding
  LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION public.match_victory_checkins(
  query_embedding extensions.vector(768),
  match_threshold float DEFAULT 0.3,
  match_count int DEFAULT 5,
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  freeform_text text,
  battle_category text,
  emotion_tags text[],
  trigger_tags text[],
  feeling text,
  self_reported_victory boolean,
  created_at timestamptz,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    vc.id,
    vc.freeform_text,
    vc.battle_category,
    vc.emotion_tags,
    vc.trigger_tags,
    vc.feeling,
    vc.self_reported_victory,
    vc.created_at,
    1 - (vc.embedding <=> query_embedding) AS similarity
  FROM public.victory_checkins vc
  WHERE vc.embedding IS NOT NULL
    AND vc.user_id = COALESCE(auth.uid(), p_user_id)
    AND 1 - (vc.embedding <=> query_embedding) > match_threshold
  ORDER BY vc.embedding <=> query_embedding
  LIMIT match_count;
$$;
