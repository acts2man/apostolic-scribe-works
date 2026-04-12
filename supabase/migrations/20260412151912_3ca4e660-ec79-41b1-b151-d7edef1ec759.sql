-- Daily check-ins for retention
CREATE TABLE public.daily_checkins (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  mood text NOT NULL DEFAULT 'focused',
  suggested_action text,
  checkin_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, checkin_date)
);

ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own checkins" ON public.daily_checkins FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own checkins" ON public.daily_checkins FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own checkins" ON public.daily_checkins FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own checkins" ON public.daily_checkins FOR DELETE USING (auth.uid() = user_id);

-- Engagement streaks
CREATE TABLE public.engagement_streaks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_active_date date,
  total_active_days integer NOT NULL DEFAULT 0,
  weekly_focus text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.engagement_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own streaks" ON public.engagement_streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own streaks" ON public.engagement_streaks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own streaks" ON public.engagement_streaks FOR UPDATE USING (auth.uid() = user_id);

CREATE TRIGGER update_engagement_streaks_updated_at
  BEFORE UPDATE ON public.engagement_streaks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Weekly focus
CREATE TABLE public.weekly_focus (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  focus_area text NOT NULL DEFAULT 'study',
  week_start date NOT NULL DEFAULT date_trunc('week', CURRENT_DATE)::date,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

ALTER TABLE public.weekly_focus ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own focus" ON public.weekly_focus FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own focus" ON public.weekly_focus FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own focus" ON public.weekly_focus FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own focus" ON public.weekly_focus FOR DELETE USING (auth.uid() = user_id);