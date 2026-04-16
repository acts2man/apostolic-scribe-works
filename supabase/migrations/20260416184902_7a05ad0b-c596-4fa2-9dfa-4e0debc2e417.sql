create extension if not exists "pgcrypto";

create table if not exists public.verses (
  id text primary key,
  book text not null,
  chapter integer not null,
  verse integer not null,
  text_kjv text not null
);

create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  verse_id text not null,
  position integer not null,
  english_word text,
  greek_word text,
  transliteration text,
  strongs_number text
);

create table if not exists public.lexicon (
  strongs_number text primary key,
  word text,
  definition text,
  extended_definition text
);

create table if not exists public.cross_references (
  id uuid primary key default gen_random_uuid(),
  source_verse text not null,
  target_verse text not null
);

create index if not exists idx_words_verse_id on public.words(verse_id);
create index if not exists idx_words_strongs_number on public.words(strongs_number);
create index if not exists idx_cross_references_source_verse on public.cross_references(source_verse);

-- Enable RLS on all tables (public reference data — readable by anyone)
alter table public.verses enable row level security;
alter table public.words enable row level security;
alter table public.lexicon enable row level security;
alter table public.cross_references enable row level security;

-- Public read access for all reference tables
create policy "Verses are viewable by everyone"
  on public.verses for select
  using (true);

create policy "Words are viewable by everyone"
  on public.words for select
  using (true);

create policy "Lexicon is viewable by everyone"
  on public.lexicon for select
  using (true);

create policy "Cross references are viewable by everyone"
  on public.cross_references for select
  using (true);