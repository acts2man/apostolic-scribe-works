CREATE TABLE IF NOT EXISTS public.message_builder_guide_sections (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key   text NOT NULL UNIQUE,
  title         text NOT NULL,
  body_html     text NOT NULL DEFAULT '',
  display_order int NOT NULL DEFAULT 0,
  is_published  boolean NOT NULL DEFAULT true,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.message_builder_guide_sections TO authenticated;
GRANT ALL ON public.message_builder_guide_sections TO service_role;

ALTER TABLE public.message_builder_guide_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can read mb guide" ON public.message_builder_guide_sections;
CREATE POLICY "Authenticated can read mb guide"
  ON public.message_builder_guide_sections FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins insert mb guide" ON public.message_builder_guide_sections;
CREATE POLICY "Admins insert mb guide"
  ON public.message_builder_guide_sections FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins update mb guide" ON public.message_builder_guide_sections;
CREATE POLICY "Admins update mb guide"
  ON public.message_builder_guide_sections FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins delete mb guide" ON public.message_builder_guide_sections;
CREATE POLICY "Admins delete mb guide"
  ON public.message_builder_guide_sections FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_message_builder_guide_sections_updated_at ON public.message_builder_guide_sections;
CREATE TRIGGER update_message_builder_guide_sections_updated_at
  BEFORE UPDATE ON public.message_builder_guide_sections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

NOTIFY pgrst, 'reload schema';