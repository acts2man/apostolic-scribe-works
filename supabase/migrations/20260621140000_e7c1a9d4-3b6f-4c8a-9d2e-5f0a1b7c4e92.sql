-- Victory Area-Teaching layer (Phase 1, step 1):
--   1) admin role primitive (user_roles + has_role)
--   2) authored, shared, admin-editable victory_area_teachings
--   3) five seed area STUBS (no prose content — authored in the admin editor)
--
-- Idempotent. Stamped above main's newest migration (the prior ones were
-- hand-rounded to 12:00/13:00, ahead of real wall-clock) to avoid the
-- out-of-order collision; the CI check added in this PR enforces this going forward.

-- ─────────────────────────────────────────────────────────────
-- 1) Admin role primitive (standard secure Supabase pattern)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_roles (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role    text NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- A user may read their OWN roles; NO client write policies → no self-elevation
-- (roles are granted by service role / seed only).
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

-- has_role: SECURITY DEFINER so policies can call it without hitting user_roles'
-- own RLS (avoids recursion); search_path locked to public.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

-- Seed the admin role for the owner account.
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'revtjohnson83@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- 2) Authored area teachings (shared; admin-editable)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.victory_area_teachings (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                text NOT NULL UNIQUE,
  title               text NOT NULL,
  tagline             text,
  archetype           text NOT NULL CHECK (archetype IN ('ladder','daily-vigilance','commitment','reflection')),
  is_keystone         boolean NOT NULL DEFAULT false,
  display_order       int NOT NULL DEFAULT 0,
  is_published        boolean NOT NULL DEFAULT true,
  why_html            text,
  principle_html      text,
  accountability_html text,
  progression         jsonb NOT NULL DEFAULT '[]'::jsonb,   -- [{key,title,detail_html}]
  practice            jsonb NOT NULL DEFAULT '{}'::jsonb,   -- {cadence, tracking_type, ...}
  scripture_anchor    jsonb NOT NULL DEFAULT '[]'::jsonb,   -- [{reference,text}]
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_area_teachings ENABLE ROW LEVEL SECURITY;

-- Any authenticated user may READ the shared teachings.
DROP POLICY IF EXISTS "Authenticated can read area teachings" ON public.victory_area_teachings;
CREATE POLICY "Authenticated can read area teachings"
  ON public.victory_area_teachings FOR SELECT
  TO authenticated
  USING (true);

-- Only admins may write.
DROP POLICY IF EXISTS "Admins can insert area teachings" ON public.victory_area_teachings;
CREATE POLICY "Admins can insert area teachings"
  ON public.victory_area_teachings FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update area teachings" ON public.victory_area_teachings;
CREATE POLICY "Admins can update area teachings"
  ON public.victory_area_teachings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete area teachings" ON public.victory_area_teachings;
CREATE POLICY "Admins can delete area teachings"
  ON public.victory_area_teachings FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_victory_area_teachings_updated_at ON public.victory_area_teachings;
CREATE TRIGGER update_victory_area_teachings_updated_at
  BEFORE UPDATE ON public.victory_area_teachings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─────────────────────────────────────────────────────────────
-- 3) Seed the five area STUBS only (slug/title/archetype/keystone/order).
--    No prose content — the six parts are authored in the admin editor.
-- ─────────────────────────────────────────────────────────────
INSERT INTO public.victory_area_teachings (slug, title, archetype, is_keystone, display_order)
VALUES
  ('ruling-your-spirit', 'Ruling Your Spirit', 'daily-vigilance', true,  1),
  ('prayer',             'Prayer',             'ladder',          false, 2),
  ('the-word',           'The Word',           'ladder',          false, 3),
  ('ministry',           'Ministry',           'commitment',      false, 4),
  ('submission',         'Submission',         'reflection',      false, 5)
ON CONFLICT (slug) DO NOTHING;

NOTIFY pgrst, 'reload schema';
