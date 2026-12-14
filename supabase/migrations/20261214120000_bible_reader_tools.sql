-- Bible Reader tools (2026-12-14): saved highlights and bookmarks, search, cross-references
-- and the Strong's concordance. The two tables are personal (owner-only RLS); the functions
-- only read reference tables that are already public (verses, cross_references, kjv_strongs).

-- ── Personal: highlights (one colour per verse) and bookmarks ──
create table if not exists public.bible_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book text not null,
  chapter integer not null check (chapter > 0),
  verse integer not null check (verse > 0),
  color text not null default 'gold' check (color in ('gold', 'green', 'blue', 'rose', 'violet')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, book, chapter, verse)
);
create index if not exists idx_bible_highlights_user_chapter on public.bible_highlights (user_id, book, chapter);

create table if not exists public.bible_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book text not null,
  chapter integer not null check (chapter > 0),
  verse integer not null check (verse > 0),
  created_at timestamptz not null default now(),
  unique (user_id, book, chapter, verse)
);
create index if not exists idx_bible_bookmarks_user on public.bible_bookmarks (user_id, created_at desc);

alter table public.bible_highlights enable row level security;
alter table public.bible_bookmarks enable row level security;

create policy "Users can view their own highlights" on public.bible_highlights for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can add their own highlights" on public.bible_highlights for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can change their own highlights" on public.bible_highlights for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can remove their own highlights" on public.bible_highlights for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users can view their own bookmarks" on public.bible_bookmarks for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can add their own bookmarks" on public.bible_bookmarks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can remove their own bookmarks" on public.bible_bookmarks for delete to authenticated using ((select auth.uid()) = user_id);

create trigger update_bible_highlights_updated_at before update on public.bible_highlights
  for each row execute function public.update_updated_at_column();

-- ── Canonical book order (Genesis = 1 … Revelation = 66) ──
create or replace function public.bible_book_order(p_book text)
returns integer language sql immutable parallel safe set search_path = '' as $$
  select coalesce(array_position(array['Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Joshua','Judges','Ruth','1 Samuel','2 Samuel','1 Kings','2 Kings','1 Chronicles','2 Chronicles','Ezra','Nehemiah','Esther','Job','Psalms','Proverbs','Ecclesiastes','Song of Solomon','Isaiah','Jeremiah','Lamentations','Ezekiel','Daniel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi','Matthew','Mark','Luke','John','Acts','Romans','1 Corinthians','2 Corinthians','Galatians','Ephesians','Philippians','Colossians','1 Thessalonians','2 Thessalonians','1 Timothy','2 Timothy','Titus','Philemon','Hebrews','James','1 Peter','2 Peter','1 John','2 John','3 John','Jude','Revelation']::text[], p_book), 999)
$$;

-- ── Every Strong's number in a verse, compounds ("G1012+G5087") split ──
create or replace function public.strongs_of(p_words jsonb)
returns text[] language sql immutable parallel safe set search_path = '' as $$
  select coalesce(array_agg(distinct btrim(p)) filter (where btrim(p) <> ''), '{}'::text[])
  from jsonb_array_elements(coalesce(p_words, '[]'::jsonb)) e,
       regexp_split_to_table(e->>'strongs', '\+') p
  where e->>'strongs' is not null
$$;
create index if not exists idx_kjv_strongs_numbers on public.kjv_strongs using gin (public.strongs_of(words));

-- ── Concordance: every verse where an original word stands behind the English ──
create or replace function public.bible_concordance(p_strongs text, p_limit integer default 500)
returns table (book text, chapter integer, verse integer, words jsonb, total bigint)
language sql stable set search_path = '' as $$
  select k.book, k.chapter, k.verse, k.words, count(*) over ()
  from public.kjv_strongs k
  where public.strongs_of(k.words) @> array[upper(btrim(p_strongs))]
  order by public.bible_book_order(k.book), k.chapter, k.verse
  limit least(greatest(coalesce(p_limit, 500), 1), 2000)
$$;

-- ── Search the KJV: whole words / phrases, case-insensitive ──
create or replace function public.bible_search(p_query text, p_limit integer default 200)
returns table (book text, chapter integer, verse integer, text text, total bigint)
language sql stable set search_path = '' as $$
  with q as (
    select '\m' || regexp_replace(regexp_replace(btrim(p_query), '([.^$*+?()\[\]{}|\\])', '\\\1', 'g'), '\s+', '\\s+', 'g') || '\M' as rx
    where length(btrim(coalesce(p_query, ''))) >= 2
  )
  select v.book, v.chapter, v.verse, v.text_kjv, count(*) over ()
  from public.verses v, q
  where v.text_kjv ~* q.rx
  order by public.bible_book_order(v.book), v.chapter, v.verse
  limit least(greatest(coalesce(p_limit, 200), 1), 1000)
$$;

-- ── Cross-references for one verse, with each target's KJV text ──
create or replace function public.bible_cross_references(p_ref text)
returns table (ref text, book text, chapter integer, verse integer, text text)
language sql stable set search_path = '' as $$
  select distinct on (public.bible_book_order(v.book), v.chapter, v.verse)
         c.target_verse, v.book, v.chapter, v.verse, v.text_kjv
  from public.cross_references c
  join public.verses v on v.id = c.target_verse
  where c.source_verse = p_ref
  order by public.bible_book_order(v.book), v.chapter, v.verse
$$;

-- How many cross-references each verse of a chapter has (for the margin marks).
create or replace function public.bible_cross_reference_counts(p_book text, p_chapter integer)
returns table (verse integer, refs bigint)
language sql stable set search_path = '' as $$
  select v.verse, count(c.id)
  from public.verses v
  join public.cross_references c on c.source_verse = v.id
  where v.book = p_book and v.chapter = p_chapter
  group by v.verse
$$;
