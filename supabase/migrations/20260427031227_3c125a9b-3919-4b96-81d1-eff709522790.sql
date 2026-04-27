CREATE TABLE IF NOT EXISTS public.interlinear_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book text NOT NULL,
  chapter integer NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(book, chapter)
);

ALTER TABLE public.interlinear_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read interlinear cache"
ON public.interlinear_cache
FOR SELECT
TO authenticated
USING (true);

CREATE INDEX IF NOT EXISTS idx_interlinear_cache_book_chapter
ON public.interlinear_cache (book, chapter);