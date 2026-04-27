CREATE TABLE public.kjv_strongs (
  id BIGSERIAL PRIMARY KEY,
  book TEXT NOT NULL,
  chapter INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  words JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT kjv_strongs_unique_verse UNIQUE (book, chapter, verse)
);

CREATE INDEX idx_kjv_strongs_book_chapter ON public.kjv_strongs (book, chapter);

ALTER TABLE public.kjv_strongs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "KJV Strong's data is publicly readable"
ON public.kjv_strongs
FOR SELECT
USING (true);