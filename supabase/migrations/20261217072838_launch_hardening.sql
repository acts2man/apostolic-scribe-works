-- Launch hardening, from the 2026-12-17 pre-launch test sweep.
--
-- 1. match_* functions: a visitor with the public (anon) key could pass any
--    p_user_id and read that member's knowledge base / Victory check-ins, and the
--    public avatars bucket listed every member's id. COALESCE(auth.uid(), p_user_id)
--    let p_user_id through whenever there was no signed-in user, which includes
--    anon. Now p_user_id is honoured only for the server's own service-role calls.
--    Signed-in callers are still scoped to themselves, so nothing that works today
--    changes (see CLAUDE.md: do NOT revoke EXECUTE from anon/authenticated).

CREATE OR REPLACE FUNCTION public.match_knowledge_base(query_embedding extensions.vector, match_threshold double precision DEFAULT 0.3, match_count integer DEFAULT 5, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, title text, content text, tags text[], scripture_refs text[], tone text, similarity double precision)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
    AND kbe.user_id = COALESCE(auth.uid(), CASE WHEN auth.role() = 'service_role' THEN p_user_id END)
    AND 1 - (kbe.embedding <=> query_embedding) > match_threshold
  ORDER BY kbe.embedding <=> query_embedding
  LIMIT match_count;
$function$
;

CREATE OR REPLACE FUNCTION public.match_victory_checkins(query_embedding extensions.vector, match_threshold double precision DEFAULT 0.3, match_count integer DEFAULT 5, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, freeform_text text, battle_category text, emotion_tags text[], trigger_tags text[], feeling text, self_reported_victory boolean, created_at timestamp with time zone, similarity double precision)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
    AND vc.user_id = COALESCE(auth.uid(), CASE WHEN auth.role() = 'service_role' THEN p_user_id END)
    AND 1 - (vc.embedding <=> query_embedding) > match_threshold
  ORDER BY vc.embedding <=> query_embedding
  LIMIT match_count;
$function$
;

CREATE OR REPLACE FUNCTION public.match_victory_knowledge_base(query_embedding extensions.vector, match_threshold double precision DEFAULT 0.3, match_count integer DEFAULT 5, p_user_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, title text, content text, category text, tags text[], similarity double precision)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  SELECT
    vkb.id,
    vkb.title,
    vkb.content,
    vkb.category,
    vkb.tags,
    1 - (vkb.embedding <=> query_embedding) AS similarity
  FROM public.victory_knowledge_base vkb
  WHERE vkb.embedding IS NOT NULL
    AND vkb.user_id = COALESCE(auth.uid(), CASE WHEN auth.role() = 'service_role' THEN p_user_id END)
    AND 1 - (vkb.embedding <=> query_embedding) > match_threshold
  ORDER BY vkb.embedding <=> query_embedding
  LIMIT match_count;
$function$
;

-- 2. Avatars: anyone could LIST the bucket (every member's user id) and any
--    signed-in member could upload any file type of any size to a public bucket.
--    Public URLs keep working without a SELECT policy (public bucket); members can
--    still see and overwrite their own (upsert needs SELECT on the object).
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own avatar" ON storage.objects;
CREATE POLICY "Users can view their own avatar" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND (SELECT auth.uid())::text = (storage.foldername(name))[1]);
UPDATE storage.buckets
   SET file_size_limit = 5242880,
       allowed_mime_types = ARRAY['image/png','image/jpeg','image/webp','image/gif']
 WHERE id = 'avatars';

-- 3. The system benchmark library and contrastive pairs (the engine's own gold
--    standards) were readable with the public key. Members and the server still
--    read them; visitors do not.
ALTER POLICY "Anyone can view system benchmarks" ON public.benchmark_library TO authenticated;
ALTER POLICY "Anyone can view system pairs or own pairs" ON public.contrastive_pairs TO authenticated;

-- 4. Rows left behind when an account is deleted any way other than
--    delete-account (dashboard, admin API): profiles, subscriptions and 30+ other
--    tables have no foreign key to auth.users. Remove a member's rows whenever
--    their auth user goes, the same way delete-account does. BEFORE, so tables
--    whose foreign key does not cascade (ai_jobs, results) are emptied first.
CREATE OR REPLACE FUNCTION public.cleanup_deleted_auth_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.delete_user_data(OLD.id);
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.cleanup_deleted_auth_user() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS on_auth_user_deleted_cleanup ON auth.users;
CREATE TRIGGER on_auth_user_deleted_cleanup
  BEFORE DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.cleanup_deleted_auth_user();

-- The orphans found on 2026-12-17 (test accounts removed through the admin API on 2026-12-16).
DO $$
DECLARE o uuid;
BEGIN
  FOR o IN
    SELECT DISTINCT user_id FROM public.profiles WHERE user_id NOT IN (SELECT id FROM auth.users)
    UNION SELECT DISTINCT user_id FROM public.subscriptions WHERE user_id NOT IN (SELECT id FROM auth.users)
  LOOP
    PERFORM public.delete_user_data(o);
  END LOOP;
END $$;

-- 5. Contact form: no limit at all, and it emails a copy to whatever address is
--    typed in. The function records each send here and refuses past the limits.
CREATE TABLE IF NOT EXISTS public.contact_sends (
  id bigserial PRIMARY KEY,
  ip_hash text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS contact_sends_ip_time ON public.contact_sends (ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS contact_sends_email_time ON public.contact_sends (email, created_at DESC);
ALTER TABLE public.contact_sends ENABLE ROW LEVEL SECURITY;  -- no policy: service role only
REVOKE ALL ON public.contact_sends FROM anon, authenticated;
