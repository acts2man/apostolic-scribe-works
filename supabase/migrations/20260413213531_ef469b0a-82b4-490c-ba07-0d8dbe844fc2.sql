
CREATE TABLE public.contrastive_pairs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  category TEXT NOT NULL DEFAULT 'reasoning',
  title TEXT NOT NULL,
  scripture_refs TEXT[] NOT NULL DEFAULT '{}',
  positive_example TEXT NOT NULL DEFAULT '',
  negative_example TEXT NOT NULL DEFAULT '',
  why_positive_is_better TEXT NOT NULL DEFAULT '',
  why_negative_fails TEXT NOT NULL DEFAULT '',
  key_difference_tags TEXT[] NOT NULL DEFAULT '{}',
  applies_to_engines TEXT[] NOT NULL DEFAULT '{}',
  confidence REAL NOT NULL DEFAULT 0.9,
  source_type TEXT NOT NULL DEFAULT 'admin_curated',
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.contrastive_pairs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view system pairs or own pairs"
  ON public.contrastive_pairs FOR SELECT
  USING ((is_system = true) OR (auth.uid() = user_id));

CREATE POLICY "Users can create their own pairs"
  ON public.contrastive_pairs FOR INSERT
  WITH CHECK ((auth.uid() = user_id) AND (is_system = false));

CREATE POLICY "Users can update their own pairs"
  ON public.contrastive_pairs FOR UPDATE
  USING ((auth.uid() = user_id) AND (is_system = false));

CREATE POLICY "Users can delete their own pairs"
  ON public.contrastive_pairs FOR DELETE
  USING ((auth.uid() = user_id) AND (is_system = false));

CREATE INDEX idx_contrastive_pairs_category ON public.contrastive_pairs(category);
CREATE INDEX idx_contrastive_pairs_engines ON public.contrastive_pairs USING GIN(applies_to_engines);

CREATE TRIGGER update_contrastive_pairs_updated_at
  BEFORE UPDATE ON public.contrastive_pairs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
