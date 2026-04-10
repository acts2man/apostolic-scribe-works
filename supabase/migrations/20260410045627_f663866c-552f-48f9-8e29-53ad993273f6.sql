
-- Enable vector extension in extensions schema
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- Add embedding columns using explicit schema reference
ALTER TABLE public.knowledge_base_entries ADD COLUMN IF NOT EXISTS embedding extensions.vector(768);
ALTER TABLE public.victory_knowledge_base ADD COLUMN IF NOT EXISTS embedding extensions.vector(768);
ALTER TABLE public.victory_checkins ADD COLUMN IF NOT EXISTS embedding extensions.vector(768);

-- Similarity search function for preaching KB
CREATE OR REPLACE FUNCTION public.match_knowledge_base(
  query_embedding extensions.vector(768),
  match_threshold float DEFAULT 0.3,
  match_count int DEFAULT 5,
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  content text,
  tags text[],
  scripture_refs text[],
  tone text,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    kbe.id,
    kbe.title,
    kbe.content,
    kbe.tags,
    kbe.scripture_refs,
    kbe.tone,
    1 - (kbe.embedding <=> query_embedding) AS similarity
  FROM public.knowledge_base_entries kbe
  WHERE kbe.embedding IS NOT NULL
    AND (p_user_id IS NULL OR kbe.user_id = p_user_id)
    AND 1 - (kbe.embedding <=> query_embedding) > match_threshold
  ORDER BY kbe.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- Similarity search function for Victory KB
CREATE OR REPLACE FUNCTION public.match_victory_knowledge_base(
  query_embedding extensions.vector(768),
  match_threshold float DEFAULT 0.3,
  match_count int DEFAULT 5,
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  content text,
  category text,
  tags text[],
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    vkb.id,
    vkb.title,
    vkb.content,
    vkb.category,
    vkb.tags,
    1 - (vkb.embedding <=> query_embedding) AS similarity
  FROM public.victory_knowledge_base vkb
  WHERE vkb.embedding IS NOT NULL
    AND (p_user_id IS NULL OR vkb.user_id = p_user_id)
    AND 1 - (vkb.embedding <=> query_embedding) > match_threshold
  ORDER BY vkb.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- Similarity search function for Victory check-ins (pattern detection)
CREATE OR REPLACE FUNCTION public.match_victory_checkins(
  query_embedding extensions.vector(768),
  match_threshold float DEFAULT 0.3,
  match_count int DEFAULT 5,
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  freeform_text text,
  battle_category text,
  emotion_tags text[],
  trigger_tags text[],
  feeling text,
  self_reported_victory boolean,
  created_at timestamptz,
  similarity float
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT
    vc.id,
    vc.freeform_text,
    vc.battle_category,
    vc.emotion_tags,
    vc.trigger_tags,
    vc.feeling,
    vc.self_reported_victory,
    vc.created_at,
    1 - (vc.embedding <=> query_embedding) AS similarity
  FROM public.victory_checkins vc
  WHERE vc.embedding IS NOT NULL
    AND (p_user_id IS NULL OR vc.user_id = p_user_id)
    AND 1 - (vc.embedding <=> query_embedding) > match_threshold
  ORDER BY vc.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- Context usage log for memory feedback loop
CREATE TABLE public.context_usage_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  source_table text NOT NULL,
  source_id uuid,
  generation_type text NOT NULL,
  context_summary text,
  influence_weight text DEFAULT 'moderate',
  section_used_in text,
  user_reaction text DEFAULT 'neutral',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.context_usage_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own context logs"
ON public.context_usage_log FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own context logs"
ON public.context_usage_log FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own context logs"
ON public.context_usage_log FOR UPDATE
USING (auth.uid() = user_id);
