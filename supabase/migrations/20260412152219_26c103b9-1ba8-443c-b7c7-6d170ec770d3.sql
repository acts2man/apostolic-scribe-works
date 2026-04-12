CREATE TABLE public.formation_snapshots (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  week_start date NOT NULL,
  signals jsonb NOT NULL DEFAULT '[]'::jsonb,
  insights text[] NOT NULL DEFAULT '{}'::text[],
  categories jsonb NOT NULL DEFAULT '{}'::jsonb,
  summary_text text,
  suggested_next_step text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

ALTER TABLE public.formation_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own snapshots" ON public.formation_snapshots FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own snapshots" ON public.formation_snapshots FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own snapshots" ON public.formation_snapshots FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own snapshots" ON public.formation_snapshots FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_formation_snapshots_updated_at
  BEFORE UPDATE ON public.formation_snapshots
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();