-- ─────────────────────────────────────────────────────────────────────────────
-- Admin read access for the admin dashboard
--
-- Every app table is scoped by `auth.uid() = user_id`. That is correct for
-- normal use, but it also meant the admin dashboard could only ever see the
-- admin's OWN rows: the Users page listed one user, and the overview tiles
-- counted one person's sermons and studies while labelling them platform-wide.
--
-- These policies are SELECT-only and gated on has_role(auth.uid(),'admin').
-- They add no write access, and they change nothing for non-admin users.
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all sermons" ON public.sermons;
CREATE POLICY "Admins can view all sermons"
  ON public.sermons FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all knowledge base entries" ON public.knowledge_base_entries;
CREATE POLICY "Admins can view all knowledge base entries"
  ON public.knowledge_base_entries FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all voice profiles" ON public.voice_profiles;
CREATE POLICY "Admins can view all voice profiles"
  ON public.voice_profiles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all jobs" ON public.ai_jobs;
CREATE POLICY "Admins can view all jobs"
  ON public.ai_jobs FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all study notes" ON public.study_notes_v2;
CREATE POLICY "Admins can view all study notes"
  ON public.study_notes_v2 FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all user roles" ON public.user_roles;
CREATE POLICY "Admins can view all user roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));
