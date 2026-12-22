-- Searching the Bible read all 31,102 verses for every search (about 100 ms alone, 400 ms with
-- 100 people using the app). A trigram index answers the same whole-word search in a few
-- milliseconds. The function and its results are unchanged.
create extension if not exists pg_trgm with schema extensions;
create index if not exists idx_verses_text_kjv_trgm on public.verses using gin (text_kjv extensions.gin_trgm_ops);
analyze public.verses;
