-- Victory Knowledge Base: personal life context for the Victory Assistant
CREATE TABLE public.victory_knowledge_base (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  category TEXT NOT NULL DEFAULT 'life_context',
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.victory_knowledge_base ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own victory kb entries"
  ON public.victory_knowledge_base FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own victory kb entries"
  ON public.victory_knowledge_base FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own victory kb entries"
  ON public.victory_knowledge_base FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own victory kb entries"
  ON public.victory_knowledge_base FOR DELETE
  USING (auth.uid() = user_id);

-- Timestamp trigger
CREATE TRIGGER update_victory_knowledge_base_updated_at
  BEFORE UPDATE ON public.victory_knowledge_base
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();