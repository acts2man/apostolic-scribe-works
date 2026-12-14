-- KJV repair, last three (2026-12-14): verses missing only their closing punctuation.
-- The other seven verses with no closing mark are correct: the KJV sentence runs on into the next verse.
insert into backup.kjv_text_repair_20261214 (id, text_kjv, strongs_words, tail)
select v.id, v.text_kjv, k.words, p.mark
from (values ('Exodus 34:19', '.'), ('Matthew 14:16', '.'), ('Matthew 15:10', ':')) p(id, mark)
join public.verses v on v.id = p.id
left join public.kjv_strongs k on k.book || ' ' || k.chapter || ':' || k.verse = p.id
on conflict (id) do nothing;

update public.verses v set text_kjv = v.text_kjv || p.mark
from (values ('Exodus 34:19', '.'), ('Matthew 14:16', '.'), ('Matthew 15:10', ':')) p(id, mark)
where v.id = p.id and v.text_kjv !~ '[.?!:;,]\s*$';

update public.kjv_strongs k set words = jsonb_set(k.words, array[(jsonb_array_length(k.words) - 1)::text, 'word'], to_jsonb((k.words -> -1 ->> 'word') || p.mark))
from (values ('Exodus 34:19', '.'), ('Matthew 14:16', '.'), ('Matthew 15:10', ':')) p(id, mark)
where k.book || ' ' || k.chapter || ':' || k.verse = p.id and (k.words -> -1 ->> 'word') !~ '[.?!:;,]$';
