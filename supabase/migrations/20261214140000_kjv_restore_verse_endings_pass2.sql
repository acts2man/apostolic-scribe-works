-- KJV repair, second pass (2026-12-14): 62 verse endings that the first pass skipped because
-- the verse also differs from open-bibles by spelling or a merged Psalm title (each checked by eye;
-- five corrected by hand where the source file itself is faulty: "seeit", "havethem", a doubled
-- place name), and a stray footnote marker " fn" removed from the end of six epistles.
-- Same backup table and guards as 20261214130000.
create temporary table _t2 (id text primary key, tail text not null) on commit drop;
insert into _t2 (id, tail) values
('Amos 8:14',' again.'),
('Daniel 3:14',' up?'),
('Daniel 3:29',' sort.'),
('Deuteronomy 22:3',' thyself.'),
('Deuteronomy 2:14',' unto them.'),
('Deuteronomy 4:3',' you.'),
('Exodus 25:20',' be.'),
('Exodus 39:43',' them.'),
('Ezekiel 17:24',' it.'),
('Genesis 21:17',' where he is.'),
('Genesis 23:2',' for her.'),
('Genesis 35:9',' him.'),
('Genesis 36:38',' in his stead.'),
('Genesis 41:50',' unto him.'),
('Genesis 46:20',' unto him.'),
('Genesis 46:5',' him.'),
('Hosea 10:5',' from it.'),
('Isaiah 37:38',' in his stead.'),
('Jeremiah 38:12',' so.'),
('Jeremiah 39:16',' thee.'),
('Job 14:13',' me!'),
('Joshua 10:1',' them;'),
('Joshua 11:17',' them.'),
('Joshua 13:6',' thee.'),
('Joshua 19:50',' therein.'),
('Joshua 23:7',' yourselves unto them:'),
('Judges 18:28',' therein.'),
('Judges 1:33',' unto them.'),
('Judges 21:14',' them not.'),
('Judges 21:9',' there.'),
('Judges 6:34',' him.'),
('Luke 17:22',' it.'),
('Mark 11:24',' them.'),
('Mark 12:15',' it.'),
('Matthew 26:39',' wilt.'),
('Nehemiah 11:25',' thereof,'),
('Nehemiah 11:27',' thereof,'),
('Nehemiah 3:14',' thereof.'),
('Proverbs 12:14',' unto him.'),
('Psalms 102:1',' unto thee.'),
('Psalms 119:129',' them.'),
('Psalms 120:1',' me.'),
('Psalms 131:1',' for me.'),
('Psalms 138:1',' unto thee.'),
('Psalms 139:1',' me.'),
('Psalms 13:1',' from me?'),
('Psalms 141:1',' unto thee.'),
('Psalms 20:1',' thee;'),
('Psalms 24:1',' therein.'),
('Psalms 30:1',' over me.'),
('Psalms 35:1',' against me.'),
('Psalms 39:1',' is before me.'),
('Psalms 3:1',' against me.'),
('Psalms 50:1',' thereof.'),
('Psalms 56:1',' me.'),
('Psalms 59:1',' against me.'),
('Psalms 63:1',' is;'),
('Psalms 68:1',' him.'),
('Psalms 77:1',' unto me.'),
('Psalms 7:1',' me:'),
('Psalms 86:17',' me.'),
('Psalms 88:1',' before thee:');

insert into backup.kjv_text_repair_20261214 (id, text_kjv, strongs_words, tail)
select v.id, v.text_kjv, k.words, t.tail
from _t2 t join public.verses v on v.id = t.id
left join public.kjv_strongs k on k.book || ' ' || k.chapter || ':' || k.verse = t.id
on conflict (id) do nothing;
insert into backup.kjv_text_repair_20261214 (id, text_kjv, strongs_words, tail)
select v.id, v.text_kjv, k.words, '(removed trailing " fn")'
from public.verses v
left join public.kjv_strongs k on k.book || ' ' || k.chapter || ':' || k.verse = v.id
where v.id in ('1 Corinthians 16:24','1 Thessalonians 5:28','1 Timothy 6:21','2 Corinthians 13:14','2 Thessalonians 3:18','2 Timothy 4:22')
on conflict (id) do nothing;

update public.verses v set text_kjv = v.text_kjv || t.tail
from _t2 t
where v.id = t.id and v.text_kjv !~ '[.?!:;,)''"’]\s*$';

with w as (
  select t.id,
         coalesce((select jsonb_agg(jsonb_build_object('word', r.x, 'strongs', null) order by r.o)
                   from regexp_split_to_table(btrim(t.tail), '\s+') with ordinality as r(x, o)
                   where r.x <> ''), '[]'::jsonb) as words
  from _t2 t
)
update public.kjv_strongs k set words = k.words || w.words
from w, backup.kjv_text_repair_20261214 b
where b.id = w.id and k.book || ' ' || k.chapter || ':' || k.verse = w.id and k.words = b.strongs_words;

update public.verses set text_kjv = regexp_replace(text_kjv, '\s+fn\s*$', '')
where id in ('1 Corinthians 16:24','1 Thessalonians 5:28','1 Timothy 6:21','2 Corinthians 13:14','2 Thessalonians 3:18','2 Timothy 4:22') and text_kjv ~ '\sfn\s*$';
update public.kjv_strongs k set words = k.words - (jsonb_array_length(k.words) - 1)
where k.book || ' ' || k.chapter || ':' || k.verse in ('1 Corinthians 16:24','1 Thessalonians 5:28','1 Timothy 6:21','2 Corinthians 13:14','2 Thessalonians 3:18','2 Timothy 4:22')
  and k.words -> -1 ->> 'word' = 'fn';
