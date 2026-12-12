-- Cap how many messages a knowledge base may hold, per account.
--
-- WHY A LIMIT AT ALL: knowledge_base_entries IS the voice-training corpus, and
-- the Full tier writes up to ten of them into the model's prompt cache on every
-- cold generation. Ten messages of this owner's size is ~$0.78 a cold run. An
-- unbounded library does not make generation better — MAX_CORPUS_ENTRIES already
-- caps the corpus at ten — it just leaves the other entries sitting unused while
-- the preacher has no idea which ten are doing the work.
--
-- WHY IN THE DATABASE: four separate code paths insert here (the Knowledge Base
-- upload, Save-to-KB from the Study Engine, the premium prompt input, and
-- voice-coach's edge function). A check in one of them is not a limit; this is.
--
-- NULL = unlimited. A missing profile row is treated as the DEFAULT limit, not as
-- unlimited, so the cap cannot be escaped by inserting before a profile exists.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS kb_entry_limit integer DEFAULT 10;

COMMENT ON COLUMN public.profiles.kb_entry_limit IS
  'Max knowledge_base_entries this account may hold. NULL = unlimited (grandfathered). New accounts default to 10.';

-- Grandfather the two existing accounts. Both pre-date the limit and already hold
-- more than ten (25 and 146), so capping them would either break their uploads or
-- demand they delete work they have already done. They curate their ten through
-- the Voice Training panel instead; the rest stay in the library, unused.
UPDATE public.profiles
SET kb_entry_limit = NULL
WHERE user_id IN (
  '69558ec4-5821-4f48-8f80-a28cc57f7a58',
  'ff0b42bc-f131-4b0e-95a8-76489aa63836'
);

CREATE OR REPLACE FUNCTION public.enforce_kb_entry_limit()
RETURNS trigger
LANGUAGE plpgsql
-- SECURITY DEFINER so the count is the TRUE count. Under RLS an invoker-rights
-- check could see fewer rows than exist and wave an insert through. It reads
-- nothing that is not keyed to NEW.user_id, so it opens no window.
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit integer;
  v_count integer;
BEGIN
  SELECT p.kb_entry_limit INTO v_limit
  FROM public.profiles p
  WHERE p.user_id = NEW.user_id;

  IF NOT FOUND THEN
    -- No profile yet: apply the default rather than letting the insert through.
    v_limit := 10;
  ELSIF v_limit IS NULL THEN
    RETURN NEW; -- grandfathered, unlimited
  END IF;

  SELECT count(*) INTO v_count
  FROM public.knowledge_base_entries k
  WHERE k.user_id = NEW.user_id;

  IF v_count >= v_limit THEN
    RAISE EXCEPTION
      'Knowledge base is full: % of % messages. Remove one before adding another.',
      v_count, v_limit
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_kb_entry_limit ON public.knowledge_base_entries;
CREATE TRIGGER enforce_kb_entry_limit
  BEFORE INSERT ON public.knowledge_base_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_kb_entry_limit();

REVOKE ALL ON FUNCTION public.enforce_kb_entry_limit() FROM PUBLIC;
