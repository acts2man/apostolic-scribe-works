-- Study Builder (owner, 2026-12-26): "Create your own Bible study". A member names a subject, approves an
-- outline, and each week is written as a teacher's guide and a matching fill-in-the-blank student handout.
--
--   bible_studies         one row per study: what it is about, who it is for, how it moves, the names on the paper
--   bible_study_lessons   one row per week: the approved plan (title, scripture, main point) and the written lesson
--
-- Each week is its own ai_jobs row (job_type study_lesson), so it is charged, finished, or failed and refunded
-- on its own. The trigger below puts a week back when its job dies without the worker being able to say so.

create table if not exists public.bible_studies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 200),
  subtitle text not null default '' check (char_length(subtitle) <= 400),
  start_kind text not null check (start_kind in ('topic', 'character', 'passage', 'book')),
  subject text not null check (char_length(subject) between 1 and 200),
  weeks smallint not null check (weeks between 1 and 12),
  audience text not null check (audience in ('adults', 'new_converts', 'youth', 'children')),
  minutes smallint not null check (minutes in (15, 30, 45, 60)),
  flow text not null check (flow in ('story', 'passage', 'topic', 'discussion', 'own')),
  direction text not null default '' check (char_length(direction) <= 6000),
  church_name text not null default '' check (char_length(church_name) <= 120),
  teacher_name text not null default '' check (char_length(teacher_name) <= 120),
  show_blanks boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bible_studies_user_idx on public.bible_studies (user_id, updated_at desc);

create table if not exists public.bible_study_lessons (
  id uuid primary key default gen_random_uuid(),
  study_id uuid not null references public.bible_studies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  position smallint not null check (position between 1 and 24),
  title text not null default '' check (char_length(title) <= 200),
  scripture text not null default '' check (char_length(scripture) <= 200),
  main_point text not null default '' check (char_length(main_point) <= 600),
  status text not null default 'planned' check (status in ('planned', 'writing', 'ready', 'failed')),
  job_id uuid,
  -- The written lesson. Answer words are marked [[like this]] in one place only, so the
  -- student's blanks and the teacher's answers can never disagree.
  content jsonb,
  -- The version a rewrite replaced, so it can be brought back.
  previous jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bible_study_lessons_study_idx on public.bible_study_lessons (study_id, position);
create index if not exists bible_study_lessons_user_idx on public.bible_study_lessons (user_id);
create index if not exists bible_study_lessons_job_idx on public.bible_study_lessons (job_id) where job_id is not null;

drop trigger if exists update_bible_studies_updated_at on public.bible_studies;
create trigger update_bible_studies_updated_at before update on public.bible_studies
  for each row execute function public.update_updated_at_column();
drop trigger if exists update_bible_study_lessons_updated_at on public.bible_study_lessons;
create trigger update_bible_study_lessons_updated_at before update on public.bible_study_lessons
  for each row execute function public.update_updated_at_column();

alter table public.bible_studies enable row level security;
alter table public.bible_study_lessons enable row level security;
revoke all on public.bible_studies, public.bible_study_lessons from anon;
grant select, insert, update, delete on public.bible_studies, public.bible_study_lessons to authenticated;
grant all on public.bible_studies, public.bible_study_lessons to service_role;

drop policy if exists "Members keep their own studies" on public.bible_studies;
create policy "Members keep their own studies" on public.bible_studies for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- A week can only be put in a study its owner also owns.
drop policy if exists "Members keep their own lessons" on public.bible_study_lessons;
create policy "Members keep their own lessons" on public.bible_study_lessons for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.bible_studies s where s.id = study_id and s.user_id = (select auth.uid())));

-- View As (admin sees and edits only the viewed member; every change logged): same four policies and trigger
-- as every other member-owned table (20261216220000_view_as_admin_edits.sql).
do $$
declare t text;
begin
  foreach t in array array['bible_studies', 'bible_study_lessons'] loop
    execute format('drop policy if exists "View As: only the viewed member" on public.%I', t);
    execute format('drop policy if exists "View As: deletes only the viewed member" on public.%I', t);
    execute format('drop policy if exists "View As: read the viewed member" on public.%I', t);
    execute format('drop policy if exists "View As: admin edits the viewed member" on public.%I', t);
    execute format('drop trigger if exists view_as_log_edit on public.%I', t);
    execute format($p$create policy "View As: only the viewed member" on public.%I
      as restrictive for all to authenticated
      using (not (select public.view_as_requested()) or user_id = (select public.view_as_target()))
      with check (not (select public.view_as_requested()) or user_id = (select public.view_as_target()))$p$, t);
    execute format($p$create policy "View As: deletes only the viewed member" on public.%I
      as restrictive for delete to authenticated
      using (not (select public.view_as_requested()) or user_id = (select public.view_as_target()))$p$, t);
    execute format($p$create policy "View As: read the viewed member" on public.%I
      as permissive for select to authenticated using (user_id = (select public.view_as_target()))$p$, t);
    execute format($p$create policy "View As: admin edits the viewed member" on public.%I
      as permissive for all to authenticated
      using (user_id = (select public.view_as_target())) with check (user_id = (select public.view_as_target()))$p$, t);
    execute format($p$create trigger view_as_log_edit after insert or update or delete on public.%I
      for each row execute function public.log_view_as_edit()$p$, t);
  end loop;
end;
$$;

-- A lesson's job failed (including one the sweep gave up on): the week goes back to what it was.
create or replace function public.release_failed_study_lesson()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.job_type = 'study_lesson' and new.status = 'failed' and old.status is distinct from 'failed' then
    update public.bible_study_lessons
       set status = case when content is null then 'failed' else 'ready' end
     where job_id = new.id and user_id = new.user_id and status = 'writing';
  end if;
  return null;
end;
$$;
revoke all on function public.release_failed_study_lesson() from public, anon, authenticated;
drop trigger if exists ai_jobs_release_study_lesson on public.ai_jobs;
create trigger ai_jobs_release_study_lesson after update of status on public.ai_jobs
  for each row execute function public.release_failed_study_lesson();

-- Prices (owner, 2026-12-26): 20 credits for the outline, 25 for each week written. Group "study" = Believer and Minister.
insert into public.credit_prices (feature, credits, grp, label) values
  ('study_outline', 20, 'study', 'Study Builder: outline'),
  ('study_lesson', 25, 'study', 'Study Builder: one week written')
on conflict (feature) do update set credits = excluded.credits, grp = excluded.grp, label = excluded.label;
