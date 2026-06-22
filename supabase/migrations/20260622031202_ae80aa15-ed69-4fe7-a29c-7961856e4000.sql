
CREATE TABLE IF NOT EXISTS public.victory_area_plans (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  area_slug        text NOT NULL REFERENCES public.victory_area_teachings(slug) ON DELETE CASCADE,
  archetype        text NOT NULL CHECK (archetype IN ('ladder','daily-vigilance','commitment','reflection')),
  status           text NOT NULL DEFAULT 'active',
  progress         jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at       timestamptz NOT NULL DEFAULT now(),
  last_activity_at timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, area_slug)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.victory_area_plans TO authenticated;
GRANT ALL ON public.victory_area_plans TO service_role;

ALTER TABLE public.victory_area_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own plans" ON public.victory_area_plans;
CREATE POLICY "Users manage their own plans" ON public.victory_area_plans
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS update_victory_area_plans_updated_at ON public.victory_area_plans;
CREATE TRIGGER update_victory_area_plans_updated_at
  BEFORE UPDATE ON public.victory_area_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_victory_area_plans_user ON public.victory_area_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_victory_area_plans_area ON public.victory_area_plans(area_slug);

CREATE TABLE IF NOT EXISTS public.victory_area_activity (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id    uuid NOT NULL REFERENCES public.victory_area_plans(id) ON DELETE CASCADE,
  area_slug  text NOT NULL,
  event_type text NOT NULL,
  detail     jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.victory_area_activity TO authenticated;
GRANT ALL ON public.victory_area_activity TO service_role;

ALTER TABLE public.victory_area_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own activity" ON public.victory_area_activity;
CREATE POLICY "Users manage their own activity" ON public.victory_area_activity
  FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_victory_area_activity_user_created ON public.victory_area_activity(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_victory_area_activity_plan ON public.victory_area_activity(plan_id);

NOTIFY pgrst, 'reload schema';
