-- Which original words stand behind an English KJV word (2026-12-14), most used first,
-- with the lexicon's spelling and short definition. Used by the Study Engine's
-- "Follow a word" and word studies to ground the study in the real Strong's data.
create or replace function public.bible_word_strongs(p_word text, p_limit integer default 5)
returns table (strongs text, uses bigint, original text, definition text)
language sql stable set search_path = '' as $$
  with hits as (
    select btrim(sn) as sn
    from public.kjv_strongs k,
         jsonb_array_elements(k.words) w,
         regexp_split_to_table(w->>'strongs', '\+') sn
    where w->>'strongs' is not null
      and lower(regexp_replace(w->>'word', '[^A-Za-z]', '', 'g')) = lower(regexp_replace(btrim(p_word), '[^A-Za-z]', '', 'g'))
  )
  select h.sn, count(*), l.word, btrim(l.definition)
  from hits h left join public.lexicon l on l.strongs_number = h.sn
  where h.sn <> ''
  group by h.sn, l.word, l.definition
  order by count(*) desc
  limit least(greatest(coalesce(p_limit, 5), 1), 20)
$$;
