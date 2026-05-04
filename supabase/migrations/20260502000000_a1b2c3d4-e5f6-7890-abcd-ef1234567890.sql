-- Security hardening: revoke anon access to SECURITY DEFINER RPC functions
-- and tighten the avatars storage bucket policy.
--
-- FIX 1: Revoke EXECUTE from anon on match_* SECURITY DEFINER functions.
-- These functions set search_path = public, extensions and bypass RLS.
-- With p_user_id DEFAULT NULL, an unauthenticated caller could pass no user_id
-- and retrieve knowledge base entries or checkins belonging to all users.
REVOKE EXECUTE ON FUNCTION public.match_knowledge_base(extensions.vector, float, int, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.match_victory_knowledge_base(extensions.vector, float, int, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.match_victory_checkins(extensions.vector, float, int, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon;

-- FIX 2: Replace the open avatar SELECT policy with one scoped to authenticated users.
-- Bucket remains public=true — the frontend stores full public URLs in profiles.avatar_url
-- via getPublicUrl(); flipping public=false would break every stored avatar URL without
-- a coordinated frontend refactor to use signed URLs.
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
CREATE POLICY "Authenticated users can view avatars"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars');
