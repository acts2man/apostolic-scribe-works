
-- Spiritual Profiles (living spiritual profile per user)
CREATE TABLE public.spiritual_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  battle_areas TEXT[] NOT NULL DEFAULT '{}',
  recurring_patterns JSONB NOT NULL DEFAULT '[]',
  strengths TEXT[] NOT NULL DEFAULT '{}',
  growth_areas TEXT[] NOT NULL DEFAULT '{}',
  identity_themes TEXT[] NOT NULL DEFAULT '{}',
  trigger_patterns JSONB NOT NULL DEFAULT '[]',
  scripture_history JSONB NOT NULL DEFAULT '[]',
  prayer_focuses JSONB NOT NULL DEFAULT '[]',
  disciplines TEXT[] NOT NULL DEFAULT '{}',
  pain_points TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.spiritual_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own spiritual profile" ON public.spiritual_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own spiritual profile" ON public.spiritual_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own spiritual profile" ON public.spiritual_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own spiritual profile" ON public.spiritual_profiles FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_spiritual_profiles_updated_at BEFORE UPDATE ON public.spiritual_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Victory Check-Ins
CREATE TABLE public.victory_checkins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  battle_category TEXT,
  emotion_tags TEXT[] NOT NULL DEFAULT '{}',
  trigger_tags TEXT[] NOT NULL DEFAULT '{}',
  freeform_text TEXT NOT NULL DEFAULT '',
  scripture_referenced TEXT[] NOT NULL DEFAULT '{}',
  prayer_need TEXT,
  self_reported_victory BOOLEAN NOT NULL DEFAULT false,
  victory_note TEXT,
  feeling TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own checkins" ON public.victory_checkins FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own checkins" ON public.victory_checkins FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own checkins" ON public.victory_checkins FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own checkins" ON public.victory_checkins FOR DELETE USING (auth.uid() = user_id);

-- Victory Battles
CREATE TABLE public.victory_battles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  intensity INTEGER NOT NULL DEFAULT 5,
  scripture_anchors TEXT[] NOT NULL DEFAULT '{}',
  notes TEXT,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_battles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own battles" ON public.victory_battles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own battles" ON public.victory_battles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own battles" ON public.victory_battles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own battles" ON public.victory_battles FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_victory_battles_updated_at BEFORE UPDATE ON public.victory_battles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Victory Responses (saved AI responses)
CREATE TABLE public.victory_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  checkin_id UUID REFERENCES public.victory_checkins(id) ON DELETE SET NULL,
  battle_id UUID REFERENCES public.victory_battles(id) ON DELETE SET NULL,
  facing TEXT NOT NULL DEFAULT '',
  scripture_reveals JSONB NOT NULL DEFAULT '{}',
  beneath_surface TEXT NOT NULL DEFAULT '',
  victory_looks_like TEXT NOT NULL DEFAULT '',
  next_steps TEXT[] NOT NULL DEFAULT '{}',
  prayer_focus TEXT NOT NULL DEFAULT '',
  identity_reminder TEXT NOT NULL DEFAULT '',
  saved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own responses" ON public.victory_responses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own responses" ON public.victory_responses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own responses" ON public.victory_responses FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own responses" ON public.victory_responses FOR DELETE USING (auth.uid() = user_id);

-- Victory Prayers
CREATE TABLE public.victory_prayers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  prayer_type TEXT NOT NULL,
  title TEXT NOT NULL,
  prayer_text TEXT NOT NULL,
  scripture_basis TEXT[] NOT NULL DEFAULT '{}',
  battle_category TEXT,
  saved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_prayers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own prayers" ON public.victory_prayers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own prayers" ON public.victory_prayers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own prayers" ON public.victory_prayers FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own prayers" ON public.victory_prayers FOR DELETE USING (auth.uid() = user_id);

-- Victory Journal
CREATE TABLE public.victory_journal (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  scripture_refs TEXT[] NOT NULL DEFAULT '{}',
  mood TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_journal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own journal" ON public.victory_journal FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own journal entries" ON public.victory_journal FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own journal entries" ON public.victory_journal FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own journal entries" ON public.victory_journal FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_victory_journal_updated_at BEFORE UPDATE ON public.victory_journal FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
