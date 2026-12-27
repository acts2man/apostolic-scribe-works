-- "My bold & highlight" in the Message Builder.
-- A preacher's own way of marking a manuscript, learned from manuscripts he marked himself:
-- {"examples": "…his text with **bold**, ==highlight== and _italic_…"}. Null = not learned, and the
-- switch is not shown. The table's existing policies (own row, View As) cover the column.
alter table public.voice_profiles add column if not exists emphasis_style jsonb;

insert into public.credit_prices (feature, credits, grp, label)
values ('sermon_style', 0, 'sermon', 'Your bold and highlight on a message')
on conflict (feature) do nothing;
