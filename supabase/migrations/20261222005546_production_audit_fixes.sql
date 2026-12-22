-- Production readiness audit (2026-12-22): fixes that live in the database.
-- Safe to run twice. Nothing here changes or removes a member's data.

-- 1. The knowledge-base limit is ours to set, not the member's. "Users can update their own
--    profile" covers every column, so a member could raise profiles.kb_entry_limit (or clear it,
--    which means unlimited) with one direct request. Kept at its stored value for everyone but
--    an admin and the server; the rest of the update goes through as before.
create or replace function public.guard_profile_limits()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not public.has_role(auth.uid(), 'admin'::text) and not public.has_role(auth.uid(), 'owner'::text) then
    if tg_op = 'INSERT' then
      new.kb_entry_limit := 10;
    else
      new.kb_entry_limit := old.kb_entry_limit;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.guard_profile_limits() from public, anon, authenticated;
drop trigger if exists guard_profile_limits on public.profiles;
create trigger guard_profile_limits before insert or update on public.profiles
  for each row execute function public.guard_profile_limits();

-- 2. A member could insert their own subscriptions row with any plan if theirs was ever missing.
--    The row is made by the sign-up trigger and by the server only.
drop policy if exists "Users can insert their own subscription" on public.subscriptions;

-- 3. Help desk replies: each one emails the owner, and there was no limit on them.
create or replace function public.support_message_rate_limit()
returns trigger language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare uid uuid := (select auth.uid()); n int;
begin
  if uid is null or public.is_support_admin() then return new; end if;
  select count(*) into n from public.support_messages
   where author_id = uid and created_at > now() - interval '1 hour';
  if n >= 20 then
    raise exception 'You have sent a lot of messages in the last hour. Please wait a little and try again.'
      using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.support_message_rate_limit() from public, anon, authenticated;
drop trigger if exists support_message_rate_limit on public.support_messages;
create trigger support_message_rate_limit before insert on public.support_messages
  for each row execute function public.support_message_rate_limit();
create index if not exists support_messages_author_created_idx on public.support_messages (author_id, created_at);

-- 4. sermon-audio took any file of any size.
update storage.buckets
   set file_size_limit = 26214400,
       allowed_mime_types = array['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/m4a','audio/aac','audio/wav','audio/x-wav','audio/webm','audio/ogg','video/webm','video/mp4']
 where id = 'sermon-audio';

-- 5. A small shared limiter for public endpoints (start-checkout). Server only.
create table if not exists public.rate_hits (
  key text not null, bucket timestamptz not null, n integer not null default 0, primary key (key, bucket)
);
alter table public.rate_hits enable row level security;
revoke all on public.rate_hits from public, anon, authenticated;
grant select, insert, update, delete on public.rate_hits to service_role;
create or replace function public.rate_limit_hit(p_key text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare b timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds); c integer;
begin
  insert into public.rate_hits as r (key, bucket, n) values (p_key, b, 1)
  on conflict (key, bucket) do update set n = r.n + 1 returning n into c;
  return c <= p_max;
end $$;
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

-- 6. Looking up an account by email read every account, 1,000 at a time.
create or replace function public.find_user_id_by_email(p_email text)
returns uuid language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select u.id from auth.users u where u.email = lower(btrim(p_email)) and not u.is_sso_user limit 1;
$$;
revoke all on function public.find_user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.find_user_id_by_email(text) to service_role;

-- 7. The Walk in Victory PIN allows five tries, but the count was read, then written: many guesses
--    sent at once all read the same count. The try is now taken first, one at a time.
create or replace function public.victory_pin_take_attempt(p_user uuid, p_max integer default 5, p_lock_minutes integer default 15)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare r public.victory_pin_credentials; a integer;
begin
  select * into r from public.victory_pin_credentials where user_id = p_user for update;
  if not found then return jsonb_build_object('ok', false, 'missing', true); end if;
  if r.locked_until is not null and r.locked_until > now() then
    return jsonb_build_object('ok', false, 'locked', true,
      'retry_after', ceil(extract(epoch from (r.locked_until - now())))::int);
  end if;
  a := coalesce(r.failed_attempts, 0) + 1;
  update public.victory_pin_credentials
     set failed_attempts = case when a >= p_max then 0 else a end,
         locked_until = case when a >= p_max then now() + make_interval(mins => p_lock_minutes) else null end
   where user_id = p_user;
  return jsonb_build_object('ok', true, 'locks', a >= p_max, 'remaining', greatest(p_max - a, 0));
end $$;
revoke all on function public.victory_pin_take_attempt(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.victory_pin_take_attempt(uuid, integer, integer) to service_role;

-- 8. Housekeeping that nothing ran: old error rows, old limiter rows, the scheduler's own log.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('daily-prune', '17 8 * * *', $c$
      select public.prune_app_errors();
      delete from public.rate_hits where bucket < now() - interval '2 days';
      delete from cron.job_run_details where end_time < now() - interval '14 days';
    $c$);
  end if;
end $$;

-- 9. Table rights no browser request needs. Row security does not apply to TRUNCATE.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- 10. Foreign keys without an index: deleting a parent row had to read the whole child table.
create index if not exists support_tickets_assigned_to_idx on public.support_tickets (assigned_to);
create index if not exists support_attachments_message_id_idx on public.support_attachments (message_id);
create index if not exists support_attachments_user_id_idx on public.support_attachments (user_id);
create index if not exists support_ticket_seen_user_id_idx on public.support_ticket_seen (user_id);
create index if not exists ai_dev_activity_ticket_id_idx on public.ai_dev_activity (ticket_id);
create index if not exists app_knowledge_proposed_from_ticket_idx on public.app_knowledge (proposed_from_ticket);
create index if not exists referral_payouts_user_id_idx on public.referral_payouts (user_id);

-- 11. A study or sermon refused for credits or plan now says which it was (DETAIL), so the app can
--     offer a top-up instead of showing a general failure. The message itself is unchanged.
create or replace function public.charge_ai_job()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; units numeric;
begin
  if not exists (select 1 from public.credit_prices where feature = new.job_type) then
    return new;   -- job types with no price are not charged
  end if;
  units := coalesce(nullif(new.input_payload ->> 'credit_units', '')::numeric, 1);
  r := public.spend_credits(new.user_id, new.job_type, units, null);
  if not coalesce((r ->> 'ok')::boolean, false) then
    raise exception using errcode = 'P0001', message = r ->> 'message', detail = coalesce(r ->> 'reason', 'refused');
  end if;
  new.credit_ledger_id := nullif(r ->> 'ledger_id', '')::bigint;
  return new;
end $$;


-- 12. Hosea 1:9 had lost its last clause ("... and I will not be your God."), found by comparing every
--     verse with an independent copy of the 1769 text. It ended "ye are not my people,". Same method and
--     same backup table as the repairs of 2026-12-14.
do $$ begin
  if to_regclass('backup.kjv_text_repair_20261214') is not null then
    insert into backup.kjv_text_repair_20261214 (id, text_kjv, strongs_words, tail)
    select v.id, v.text_kjv, k.words, ' and I will not be your God.'
    from public.verses v
    left join public.kjv_strongs k on k.book = v.book and k.chapter = v.chapter and k.verse = v.verse
    where v.id = 'Hosea 1:9' and v.text_kjv ~ 'not my people,\s*$'
    on conflict (id) do nothing;
  end if;
end $$;
update public.verses set text_kjv = rtrim(text_kjv) || ' and I will not be your God.'
where id = 'Hosea 1:9' and text_kjv ~ 'not my people,\s*$';
update public.kjv_strongs set words = words || (
  select jsonb_agg(jsonb_build_object('word', w, 'strongs', null) order by n)
  from unnest(array['and', 'I', 'will', 'not', 'be', 'your', 'God.']) with ordinality u(w, n))
where book = 'Hosea' and chapter = 1 and verse = 9 and words -> -1 ->> 'word' = 'people,';

-- 13. Three hand-entered duplicates of verses that are also stored under their proper id, so a Bible
--     search listed Romans 1:16, Mark 1:15 and Habakkuk 2:4 twice. Kept in the backup table.
do $$ begin
  if to_regclass('backup.kjv_text_repair_20261214') is not null then
    insert into backup.kjv_text_repair_20261214 (id, text_kjv, tail)
    select id, text_kjv, 'duplicate row removed 2026-12-22' from public.verses
    where id in ('Romans_1_16', 'Mark_1_15', 'Habakkuk_2_4')
    on conflict (id) do nothing;
  end if;
end $$;
delete from public.verses d
where d.id in ('Romans_1_16', 'Mark_1_15', 'Habakkuk_2_4')
  and exists (select 1 from public.verses v where v.id = d.book || ' ' || d.chapter || ':' || d.verse);
