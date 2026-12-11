-- Display + manual selection for the Voice Training panel.
--
-- The panel needs each message's size and voice score next to whether it is
-- selected. Character length is not a column, and fetching every manuscript to
-- the browser to measure it would ship hundreds of kilobytes of sermon text to
-- render a list, so the measurement is done here and only the numbers travel.
--
-- Like rank_voice_corpus(), these take no user id and act only on auth.uid().
CREATE OR REPLACE FUNCTION public.voice_corpus_overview()
RETURNS TABLE (
  id uuid,
  title text,
  chars integer,
  score numeric,
  components jsonb,
  voice_rank integer,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT s.id, s.title, s.chars, s.score, s.components, k.voice_rank, k.created_at
  FROM public.score_voice_corpus(auth.uid()) s
  JOIN public.knowledge_base_entries k ON k.id = s.id
  WHERE auth.uid() IS NOT NULL
  ORDER BY k.voice_rank NULLS LAST, s.score DESC;
$$;

-- Add one message to voice training at the next free rank. Returns the rank it
-- was given, or null when all ten slots are taken (the caller then removes one
-- first — this never silently evicts somebody else's choice).
CREATE OR REPLACE FUNCTION public.add_to_voice_training(p_entry_id uuid)
RETURNS integer
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_rank integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'add_to_voice_training() requires an authenticated caller';
  END IF;

  -- Already selected: return the rank it already has rather than erroring.
  SELECT voice_rank INTO v_rank
  FROM public.knowledge_base_entries
  WHERE id = p_entry_id AND user_id = v_user AND voice_rank IS NOT NULL;
  IF v_rank IS NOT NULL THEN
    RETURN v_rank;
  END IF;

  -- Lowest unused rank in 1..10.
  SELECT g INTO v_rank
  FROM generate_series(1, 10) g
  WHERE NOT EXISTS (
    SELECT 1 FROM public.knowledge_base_entries
    WHERE user_id = v_user AND voice_rank = g
  )
  ORDER BY g
  LIMIT 1;

  IF v_rank IS NULL THEN
    RETURN NULL; -- all ten slots taken
  END IF;

  UPDATE public.knowledge_base_entries
  SET voice_rank = v_rank
  WHERE id = p_entry_id AND user_id = v_user;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'entry not found';
  END IF;

  RETURN v_rank;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_from_voice_training(p_entry_id uuid)
RETURNS boolean
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'remove_from_voice_training() requires an authenticated caller';
  END IF;
  UPDATE public.knowledge_base_entries
  SET voice_rank = NULL
  WHERE id = p_entry_id AND user_id = v_user;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.voice_corpus_overview() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.add_to_voice_training(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.remove_from_voice_training(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.voice_corpus_overview() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.add_to_voice_training(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remove_from_voice_training(uuid) TO authenticated, service_role;
