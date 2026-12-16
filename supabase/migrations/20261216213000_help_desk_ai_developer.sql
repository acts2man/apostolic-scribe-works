-- ─────────────────────────────────────────────────────────────────────────────
-- Help desk (every member) + AI Developer (admin) + the app knowledge base.
--
-- Help desk:  support_tickets, support_messages, support_attachments,
--             support_ticket_seen, the private bucket support-attachments.
--             Members read and write only their own tickets; internal notes and
--             the AI Developer's drafts are invisible to them (RLS, not screens).
-- AI Developer: ai_dev_config (switches, all OFF), ai_dev_assessments (one per run),
--             ai_dev_activity (append-only log), ai_dev_chat_messages (admin Q&A).
-- Knowledge:  app_knowledge — how the whole app works, searched by the AI Developer
--             before it answers. Synced from docs/app-knowledge + CLAUDE.md + a code
--             index by scripts/sync-app-knowledge.mjs; admins can edit; the AI
--             Developer can PROPOSE entries, which go live only when an admin approves.
-- Scheduling: pg_cron every 2 minutes calls the ai-developer function only while it is
--             switched on AND a ticket is waiting. pg_net does the call; emails go
--             through the support-notify function. Both authenticate with a random
--             token kept in Vault (ai_dev_scheduler_token), never in code.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ── who counts as support staff ──────────────────────────────────────────────
create or replace function public.is_support_admin()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.user_roles
     where user_id = (select auth.uid()) and role in ('owner', 'admin')
  );
$$;
revoke all on function public.is_support_admin() from public, anon;
grant execute on function public.is_support_admin() to authenticated, service_role;

-- ── tickets ──────────────────────────────────────────────────────────────────
create sequence if not exists public.support_ticket_seq;

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique default '',
  user_id uuid not null references auth.users(id) on delete cascade,
  reporter_email text,
  reporter_name text,
  category text not null default 'problem'
    check (category in ('problem', 'question', 'billing', 'account', 'idea', 'other')),
  subject text not null check (char_length(subject) between 3 and 200),
  description text not null check (char_length(description) between 1 and 8000),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'waiting_on_user', 'resolved', 'closed')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  assigned_to uuid references auth.users(id) on delete set null,
  page_context jsonb not null default '{}'::jsonb,
  environment jsonb not null default '{}'::jsonb,
  -- Where the AI Developer is with this ticket.
  ai_state text not null default 'new'
    check (ai_state in ('new', 'working', 'drafted', 'replied', 'waiting', 'needs_owner', 'done', 'skipped', 'failed')),
  ai_attempts int not null default 0,
  ai_last_run_at timestamptz,
  ai_error text,
  first_response_at timestamptz,
  resolved_at timestamptz,
  resolution_summary text,
  closed_at timestamptz,
  archived_at timestamptz,
  last_reporter_message_at timestamptz not null default now(),
  last_staff_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists support_tickets_user_idx on public.support_tickets (user_id, created_at desc);
create index if not exists support_tickets_queue_idx on public.support_tickets (status, archived_at, created_at desc);
create index if not exists support_tickets_ai_idx on public.support_tickets (ai_state) where archived_at is null;

-- ── messages ─────────────────────────────────────────────────────────────────
create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_kind text not null default 'user' check (author_kind in ('user', 'staff', 'ai', 'system')),
  author_id uuid,
  author_name text,
  kind text not null default 'message'
    check (kind in ('message', 'internal_note', 'status_change', 'resolution')),
  body text not null check (char_length(body) between 1 and 20000),
  metadata jsonb not null default '{}'::jsonb,
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists support_messages_ticket_idx on public.support_messages (ticket_id, created_at);

-- ── attachments (screenshots) ────────────────────────────────────────────────
create table if not exists public.support_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  message_id uuid references public.support_messages(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null unique,
  file_name text not null,
  content_type text,
  size_bytes int,
  created_at timestamptz not null default now()
);
create index if not exists support_attachments_ticket_idx on public.support_attachments (ticket_id);

-- ── read receipts (badges) ───────────────────────────────────────────────────
create table if not exists public.support_ticket_seen (
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_seen_at timestamptz not null default now(),
  primary key (ticket_id, user_id)
);

-- ── triggers: numbers, identity stamping, bookkeeping ────────────────────────
create or replace function public.support_ticket_before_insert()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := (select auth.uid());
  recent int;
begin
  new.ticket_number := 'MOS-' || lpad(nextval('public.support_ticket_seq')::text, 5, '0');
  if uid is not null then
    -- A signed-in caller can only file for themselves, and cannot pre-set staff fields.
    new.user_id := uid;
    if not public.is_support_admin() then
      select count(*) into recent from public.support_tickets
       where user_id = uid and created_at > now() - interval '1 day';
      if recent >= 15 then
        raise exception 'You have opened a lot of requests today. Please add to an existing one.'
          using errcode = 'P0001';
      end if;
      new.status := 'open';
      new.priority := 'normal';
      new.assigned_to := null;
      new.resolution_summary := null;
      new.resolved_at := null;
      new.closed_at := null;
      new.archived_at := null;
      new.first_response_at := null;
    end if;
  end if;
  new.ai_state := 'new';
  new.ai_attempts := 0;
  new.ai_error := null;
  new.last_reporter_message_at := now();
  select u.email into new.reporter_email from auth.users u where u.id = new.user_id;
  select coalesce(nullif(p.display_name, ''), split_part(new.reporter_email, '@', 1))
    into new.reporter_name from public.profiles p where p.user_id = new.user_id;
  if new.reporter_name is null then new.reporter_name := split_part(coalesce(new.reporter_email, 'Member'), '@', 1); end if;
  return new;
end;
$$;
drop trigger if exists support_ticket_before_insert on public.support_tickets;
create trigger support_ticket_before_insert before insert on public.support_tickets
  for each row execute function public.support_ticket_before_insert();

create or replace function public.support_ticket_before_update()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  -- Identity never changes after filing.
  new.user_id := old.user_id;
  new.ticket_number := old.ticket_number;
  new.reporter_email := old.reporter_email;
  if new.status in ('resolved', 'closed') and old.status not in ('resolved', 'closed') then
    new.resolved_at := coalesce(new.resolved_at, now());
  elsif new.status not in ('resolved', 'closed') then
    new.resolved_at := null;
  end if;
  if new.status = 'closed' and old.status <> 'closed' then new.closed_at := now(); end if;
  return new;
end;
$$;
drop trigger if exists support_ticket_before_update on public.support_tickets;
create trigger support_ticket_before_update before update on public.support_tickets
  for each row execute function public.support_ticket_before_update();

create or replace function public.support_message_before_insert()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is not null then
    new.author_id := uid;
    if public.is_support_admin() then
      if new.author_kind = 'user' then new.author_kind := 'staff'; end if;
      if new.author_kind = 'staff' and coalesce(new.author_name, '') = '' then new.author_name := 'Ministry OS Support'; end if;
    else
      -- A member writes plain public messages on their own tickets, nothing else.
      new.author_kind := 'user';
      new.kind := 'message';
      new.is_internal := false;
      new.metadata := '{}'::jsonb;
      select coalesce(nullif(p.display_name, ''), 'Member') into new.author_name
        from public.profiles p where p.user_id = uid;
      if new.author_name is null then new.author_name := 'Member'; end if;
    end if;
  end if;
  if new.kind = 'internal_note' then new.is_internal := true; end if;
  return new;
end;
$$;
drop trigger if exists support_message_before_insert on public.support_messages;
create trigger support_message_before_insert before insert on public.support_messages
  for each row execute function public.support_message_before_insert();

-- Bookkeeping after a message lands, and the email notification (async, via pg_net).
create or replace function public.support_message_after_insert()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  tok text;
begin
  if new.author_kind = 'user' then
    -- A member's reply reopens the conversation and hands it back to the AI Developer.
    update public.support_tickets
       set last_reporter_message_at = now(),
           status = case when status in ('waiting_on_user', 'resolved', 'closed') then 'open' else status end,
           ai_state = case when ai_state in ('waiting', 'replied', 'done', 'drafted', 'needs_owner', 'failed', 'skipped') then 'new' else ai_state end,
           ai_attempts = 0,
           archived_at = null
     where id = new.ticket_id;
  elsif new.author_kind in ('staff', 'ai') and not new.is_internal then
    -- Only a PUBLIC reply counts as a first response; internal notes never do.
    update public.support_tickets
       set first_response_at = coalesce(first_response_at, now()),
           last_staff_message_at = now()
     where id = new.ticket_id;
  end if;

  if not new.is_internal and new.kind in ('message', 'resolution') then
    begin
      select decrypted_secret into tok from vault.decrypted_secrets where name = 'ai_dev_scheduler_token' limit 1;
      if tok is not null then
        perform net.http_post(
          url := 'https://bxsoxypoztuahqffutge.supabase.co/functions/v1/support-notify',
          headers := jsonb_build_object('Content-Type', 'application/json'),
          body := jsonb_build_object('message_id', new.id, 'token', tok),
          timeout_milliseconds := 10000
        );
      end if;
    exception when others then
      -- An email is never worth losing the message over.
      raise warning 'support notify skipped: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;
drop trigger if exists support_message_after_insert on public.support_messages;
create trigger support_message_after_insert after insert on public.support_messages
  for each row execute function public.support_message_after_insert();

-- The ticket's opening description is message #0 for notifications: email the owner.
create or replace function public.support_ticket_after_insert()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  tok text;
begin
  begin
    select decrypted_secret into tok from vault.decrypted_secrets where name = 'ai_dev_scheduler_token' limit 1;
    if tok is not null then
      perform net.http_post(
        url := 'https://bxsoxypoztuahqffutge.supabase.co/functions/v1/support-notify',
        headers := jsonb_build_object('Content-Type', 'application/json'),
        body := jsonb_build_object('ticket_id', new.id, 'token', tok),
        timeout_milliseconds := 10000
      );
    end if;
  exception when others then
    raise warning 'support notify skipped: %', sqlerrm;
  end;
  return new;
end;
$$;
drop trigger if exists support_ticket_after_insert on public.support_tickets;
create trigger support_ticket_after_insert after insert on public.support_tickets
  for each row execute function public.support_ticket_after_insert();

-- ── row level security: help desk ────────────────────────────────────────────
alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
alter table public.support_attachments enable row level security;
alter table public.support_ticket_seen enable row level security;

drop policy if exists "Members read their own tickets" on public.support_tickets;
create policy "Members read their own tickets" on public.support_tickets
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Members file their own tickets" on public.support_tickets;
create policy "Members file their own tickets" on public.support_tickets
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Support staff read all tickets" on public.support_tickets;
create policy "Support staff read all tickets" on public.support_tickets
  for select to authenticated using ((select public.is_support_admin()));
drop policy if exists "Support staff update tickets" on public.support_tickets;
create policy "Support staff update tickets" on public.support_tickets
  for update to authenticated using ((select public.is_support_admin())) with check ((select public.is_support_admin()));

drop policy if exists "Members read public messages on their tickets" on public.support_messages;
create policy "Members read public messages on their tickets" on public.support_messages
  for select to authenticated using (
    not is_internal and exists (
      select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = (select auth.uid())
    )
  );
drop policy if exists "Members reply on their tickets" on public.support_messages;
create policy "Members reply on their tickets" on public.support_messages
  for insert to authenticated with check (
    not is_internal and author_kind = 'user' and exists (
      select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = (select auth.uid())
    )
  );
drop policy if exists "Support staff read all messages" on public.support_messages;
create policy "Support staff read all messages" on public.support_messages
  for select to authenticated using ((select public.is_support_admin()));
drop policy if exists "Support staff write messages" on public.support_messages;
create policy "Support staff write messages" on public.support_messages
  for insert to authenticated with check ((select public.is_support_admin()));

drop policy if exists "Members read attachments on their tickets" on public.support_attachments;
create policy "Members read attachments on their tickets" on public.support_attachments
  for select to authenticated using (
    exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = (select auth.uid()))
  );
drop policy if exists "Members attach to their tickets" on public.support_attachments;
create policy "Members attach to their tickets" on public.support_attachments
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and split_part(path, '/', 1) = (select auth.uid())::text
    and exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = (select auth.uid()))
  );
drop policy if exists "Support staff read all attachments" on public.support_attachments;
create policy "Support staff read all attachments" on public.support_attachments
  for select to authenticated using ((select public.is_support_admin()));
drop policy if exists "Support staff attach" on public.support_attachments;
create policy "Support staff attach" on public.support_attachments
  for insert to authenticated with check ((select public.is_support_admin()) and user_id = (select auth.uid()));

drop policy if exists "Own read receipts" on public.support_ticket_seen;
create policy "Own read receipts" on public.support_ticket_seen
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.support_tickets, public.support_messages, public.support_attachments, public.support_ticket_seen from anon;
grant select, insert, update on public.support_tickets to authenticated;
grant select, insert on public.support_messages to authenticated;
grant select, insert on public.support_attachments to authenticated;
grant select, insert, update, delete on public.support_ticket_seen to authenticated;

-- ── storage: private bucket for screenshots, one folder per member ───────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('support-attachments', 'support-attachments', false, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "Support attachments: members upload to own folder" on storage.objects;
create policy "Support attachments: members upload to own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'support-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
drop policy if exists "Support attachments: read own or staff" on storage.objects;
create policy "Support attachments: read own or staff" on storage.objects
  for select to authenticated using (
    bucket_id = 'support-attachments'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_support_admin()))
  );

-- ── badges and read receipts ─────────────────────────────────────────────────
create or replace function public.mark_support_ticket_seen(p_ticket uuid)
returns void
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then return; end if;
  if not exists (select 1 from public.support_tickets where id = p_ticket and (user_id = uid or public.is_support_admin())) then
    return;
  end if;
  insert into public.support_ticket_seen (ticket_id, user_id, last_seen_at) values (p_ticket, uid, now())
  on conflict (ticket_id, user_id) do update set last_seen_at = excluded.last_seen_at;
end;
$$;

-- Member badge: own tickets with a public reply from support newer than their last look.
create or replace function public.my_support_unread()
returns int
language sql stable security definer
set search_path = public, pg_temp
as $$
  select count(*)::int from public.support_tickets t
   where t.user_id = (select auth.uid())
     and t.last_staff_message_at is not null
     and t.last_staff_message_at > coalesce(
       (select s.last_seen_at from public.support_ticket_seen s where s.ticket_id = t.id and s.user_id = (select auth.uid())),
       '-infinity'::timestamptz);
$$;

-- Admin badge: open tickets (mine or unassigned) with a member message newer than my last look.
create or replace function public.admin_support_unread()
returns int
language sql stable security definer
set search_path = public, pg_temp
as $$
  select case when not public.is_support_admin() then 0 else (
    select count(*)::int from public.support_tickets t
     where t.archived_at is null
       and (t.assigned_to is null or t.assigned_to = (select auth.uid()))
       and t.last_reporter_message_at > coalesce(
         (select s.last_seen_at from public.support_ticket_seen s where s.ticket_id = t.id and s.user_id = (select auth.uid())),
         '-infinity'::timestamptz)
  ) end;
$$;

revoke all on function public.mark_support_ticket_seen(uuid), public.my_support_unread(), public.admin_support_unread() from public, anon;
grant execute on function public.mark_support_ticket_seen(uuid), public.my_support_unread(), public.admin_support_unread() to authenticated, service_role;

-- ── AI Developer ─────────────────────────────────────────────────────────────
create table if not exists public.ai_dev_config (
  id boolean primary key default true check (id),
  enabled boolean not null default false,              -- picks up new tickets by itself
  auto_reply boolean not null default false,           -- sends confident answers without waiting for an admin
  auto_reply_min_confidence text not null default 'high' check (auto_reply_min_confidence in ('medium', 'high')),
  max_runs_per_day int not null default 30 check (max_runs_per_day between 0 and 500),
  max_attempts int not null default 2 check (max_attempts between 1 and 5),
  min_age_minutes int not null default 1 check (min_age_minutes between 0 and 120),
  model text not null default 'claude-sonnet-5-5',
  max_tool_turns int not null default 10 check (max_tool_turns between 2 and 20),
  email_members boolean not null default true,         -- email a member when support replies
  email_owner boolean not null default true,           -- email the owner on new tickets and member replies
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.ai_dev_config (id) values (true) on conflict (id) do nothing;

create table if not exists public.ai_dev_assessments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references public.support_tickets(id) on delete cascade,
  created_at timestamptz not null default now(),
  trigger text not null default 'auto' check (trigger in ('auto', 'admin')),
  classification text not null default 'other'
    check (classification in ('how_to', 'bug', 'account', 'billing', 'feature_request', 'content_question', 'data_problem', 'other')),
  recommendation text not null default 'owner_decision'
    check (recommendation in ('answer', 'ask_reporter', 'code_fix', 'data_fix', 'billing_action', 'owner_decision', 'no_action')),
  confidence text not null default 'low' check (confidence in ('low', 'medium', 'high')),
  intent text,
  summary text,
  draft_reply text,
  questions jsonb not null default '[]'::jsonb,
  proposed_fix jsonb,
  evidence jsonb not null default '[]'::jsonb,
  knowledge_used jsonb not null default '[]'::jsonb,
  knowledge_gap text,
  reply_status text not null default 'draft'
    check (reply_status in ('draft', 'sent', 'discarded', 'superseded', 'none')),
  reply_sent_at timestamptz,
  reply_sent_by uuid,
  fix_status text not null default 'none' check (fix_status in ('none', 'proposed', 'approved', 'rejected', 'done')),
  fix_decided_at timestamptz,
  fix_decided_by uuid,
  fix_note text,
  model text,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_usd numeric(10, 5) not null default 0,
  tool_calls int not null default 0,
  run_ms int,
  error text
);
create index if not exists ai_dev_assessments_ticket_idx on public.ai_dev_assessments (ticket_id, created_at desc);
create index if not exists ai_dev_assessments_fix_idx on public.ai_dev_assessments (fix_status) where fix_status = 'proposed';

create table if not exists public.ai_dev_activity (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  ticket_id uuid references public.support_tickets(id) on delete set null,
  kind text not null,
  detail text,
  meta jsonb not null default '{}'::jsonb
);
create index if not exists ai_dev_activity_time_idx on public.ai_dev_activity (created_at desc);

create or replace function public.ai_dev_activity_append_only()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'ai_dev_activity is append-only';
end;
$$;
drop trigger if exists ai_dev_activity_append_only on public.ai_dev_activity;
create trigger ai_dev_activity_append_only before update or delete on public.ai_dev_activity
  for each row when (pg_trigger_depth() = 0) execute function public.ai_dev_activity_append_only();

create table if not exists public.ai_dev_chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  admin_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ai_dev_chat_conv_idx on public.ai_dev_chat_messages (conversation_id, created_at);

-- ── the app knowledge base ───────────────────────────────────────────────────
create table if not exists public.app_knowledge (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  area text not null default 'general',
  title text not null,
  body text not null,
  source text not null default 'admin' check (source in ('repo', 'engineering', 'code_index', 'admin', 'learned')),
  status text not null default 'active' check (status in ('active', 'proposed', 'archived')),
  proposed_from_ticket uuid references public.support_tickets(id) on delete set null,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  search tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(area, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(body, '')), 'C')
  ) stored
);
create index if not exists app_knowledge_search_idx on public.app_knowledge using gin (search);
create index if not exists app_knowledge_status_idx on public.app_knowledge (status, area);

create or replace function public.search_app_knowledge(p_query text, p_limit int default 8)
returns table (slug text, area text, title text, source text, snippet text, rank real)
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  q tsquery;
begin
  if not (public.is_support_admin() or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'not authorized';
  end if;
  -- Any of the words, ranked by how densely an entry covers them (length-normalised).
  -- Requiring every word (websearch) favoured long entries that mention each once.
  select to_tsquery('english', string_agg(quote_literal(lexeme), ' | '))
    into q from unnest(tsvector_to_array(to_tsvector('english', coalesce(p_query, '')))) as lexeme;
  if q is null then return; end if;
  return query
    select k.slug, k.area, k.title, k.source,
           ts_headline('english', k.body, q, 'MaxFragments=2, MaxWords=40, MinWords=12, FragmentDelimiter=" … "'),
           ts_rank_cd(k.search, q, 1)
      from public.app_knowledge k
     where k.status = 'active' and k.search @@ q
     -- Normalised by length, so a long engineering entry that mentions a word once
     -- does not outrank the short entry that is about it.
     order by ts_rank_cd(k.search, q, 1) desc, k.updated_at desc
     limit greatest(1, least(coalesce(p_limit, 8), 25));
end;
$$;
revoke all on function public.search_app_knowledge(text, int) from public, anon;
grant execute on function public.search_app_knowledge(text, int) to authenticated, service_role;

-- ── RLS: AI Developer + knowledge are staff-only; writes from the server ─────
alter table public.ai_dev_config enable row level security;
alter table public.ai_dev_assessments enable row level security;
alter table public.ai_dev_activity enable row level security;
alter table public.ai_dev_chat_messages enable row level security;
alter table public.app_knowledge enable row level security;

drop policy if exists "Support staff read config" on public.ai_dev_config;
create policy "Support staff read config" on public.ai_dev_config
  for select to authenticated using ((select public.is_support_admin()));
drop policy if exists "Support staff change config" on public.ai_dev_config;
create policy "Support staff change config" on public.ai_dev_config
  for update to authenticated using ((select public.is_support_admin())) with check ((select public.is_support_admin()));

drop policy if exists "Support staff read assessments" on public.ai_dev_assessments;
create policy "Support staff read assessments" on public.ai_dev_assessments
  for select to authenticated using ((select public.is_support_admin()));

drop policy if exists "Support staff read activity" on public.ai_dev_activity;
create policy "Support staff read activity" on public.ai_dev_activity
  for select to authenticated using ((select public.is_support_admin()));

drop policy if exists "Admins read their own developer chats" on public.ai_dev_chat_messages;
create policy "Admins read their own developer chats" on public.ai_dev_chat_messages
  for select to authenticated using ((select public.is_support_admin()) and admin_id = (select auth.uid()));

drop policy if exists "Support staff manage knowledge" on public.app_knowledge;
create policy "Support staff manage knowledge" on public.app_knowledge
  for all to authenticated using ((select public.is_support_admin())) with check ((select public.is_support_admin()));

revoke all on public.ai_dev_config, public.ai_dev_assessments, public.ai_dev_activity, public.ai_dev_chat_messages, public.app_knowledge from anon;
grant select, update on public.ai_dev_config to authenticated;
grant select on public.ai_dev_assessments, public.ai_dev_activity, public.ai_dev_chat_messages to authenticated;
grant select, insert, update, delete on public.app_knowledge to authenticated;

create or replace function public.app_knowledge_touch()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  new.updated_at := now();
  if (select auth.uid()) is not null then new.updated_by := (select auth.uid()); end if;
  return new;
end;
$$;
drop trigger if exists app_knowledge_touch on public.app_knowledge;
create trigger app_knowledge_touch before insert or update on public.app_knowledge
  for each row execute function public.app_knowledge_touch();

-- ── scheduler token (Vault) and the cron job ─────────────────────────────────
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'ai_dev_scheduler_token') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
                                'ai_dev_scheduler_token',
                                'Authenticates pg_cron / pg_net calls to ai-developer and support-notify');
  end if;
end;
$$;

create or replace function public.ai_dev_scheduler_token_ok(p_token text)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select coalesce(length(p_token), 0) >= 32 and exists (
    select 1 from vault.decrypted_secrets where name = 'ai_dev_scheduler_token' and decrypted_secret = p_token
  );
$$;
revoke all on function public.ai_dev_scheduler_token_ok(text) from public, anon, authenticated;
grant execute on function public.ai_dev_scheduler_token_ok(text) to service_role;

-- Every 2 minutes, but it only calls out while the AI Developer is switched on
-- and a ticket is actually waiting, so an idle help desk costs nothing.
do $$
begin
  perform cron.unschedule('ai-developer-sweep') where exists (select 1 from cron.job where jobname = 'ai-developer-sweep');
  perform cron.schedule('ai-developer-sweep', '*/2 * * * *', $cron$
    select net.http_post(
      url := 'https://bxsoxypoztuahqffutge.supabase.co/functions/v1/ai-developer',
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body := jsonb_build_object('action', 'sweep',
        'token', (select decrypted_secret from vault.decrypted_secrets where name = 'ai_dev_scheduler_token' limit 1)),
      timeout_milliseconds := 5000
    )
    where exists (select 1 from public.ai_dev_config where enabled)
      and exists (select 1 from public.support_tickets where ai_state = 'new' and archived_at is null)
  $cron$);
end;
$$;

-- ── View As (admin viewing the app as a member): read-only, that member only ──
-- Same three policies the View As migration puts on every member table. Applied
-- only where View As exists, so this file also runs on a database without it.
do $$
declare t text;
begin
  if to_regprocedure('public.view_as_requested()') is null or to_regprocedure('public.view_as_target()') is null then
    return;
  end if;

  foreach t in array array['support_tickets', 'support_attachments', 'support_ticket_seen'] loop
    execute format('drop policy if exists "View As: viewed member only, read-only" on public.%I', t);
    execute format($p$create policy "View As: viewed member only, read-only" on public.%I as restrictive for all to authenticated
      using ((not (select public.view_as_requested())) or (user_id = (select public.view_as_target())))
      with check (not (select public.view_as_requested()))$p$, t);
    execute format('drop policy if exists "View As: read the viewed member" on public.%I', t);
    execute format($p$create policy "View As: read the viewed member" on public.%I for select to authenticated
      using (user_id = (select public.view_as_target()))$p$, t);
  end loop;

  -- Messages: the member's own public conversation only, never internal notes.
  drop policy if exists "View As: viewed member only, read-only" on public.support_messages;
  create policy "View As: viewed member only, read-only" on public.support_messages as restrictive for all to authenticated
    using ((not (select public.view_as_requested())) or (not is_internal and exists (
      select 1 from public.support_tickets st where st.id = ticket_id and st.user_id = (select public.view_as_target()))))
    with check (not (select public.view_as_requested()));
  drop policy if exists "View As: read the viewed member" on public.support_messages;
  create policy "View As: read the viewed member" on public.support_messages for select to authenticated
    using (not is_internal and exists (
      select 1 from public.support_tickets st where st.id = ticket_id and st.user_id = (select public.view_as_target())));

  -- Staff-only tables: nothing at all while viewing as a member.
  foreach t in array array['ai_dev_config', 'ai_dev_assessments', 'ai_dev_activity', 'ai_dev_chat_messages', 'app_knowledge'] loop
    execute format('drop policy if exists "View As: staff tables hidden" on public.%I', t);
    execute format($p$create policy "View As: staff tables hidden" on public.%I as restrictive for all to authenticated
      using (not (select public.view_as_requested())) with check (not (select public.view_as_requested()))$p$, t);
  end loop;
end;
$$;

-- Read receipts are writes: none while viewing as a member.
create or replace function public.mark_support_ticket_seen(p_ticket uuid)
returns void
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := (select auth.uid());
  viewing boolean := false;
begin
  if uid is null then return; end if;
  if to_regprocedure('public.view_as_requested()') is not null then
    execute 'select public.view_as_requested()' into viewing;
    if viewing then return; end if;
  end if;
  if not exists (select 1 from public.support_tickets where id = p_ticket and (user_id = uid or public.is_support_admin())) then
    return;
  end if;
  insert into public.support_ticket_seen (ticket_id, user_id, last_seen_at) values (p_ticket, uid, now())
  on conflict (ticket_id, user_id) do update set last_seen_at = excluded.last_seen_at;
end;
$$;

-- While viewing as a member, the member badge counts that member's unread replies.
create or replace function public.my_support_unread()
returns int
language sql stable security definer
set search_path = public, pg_temp
as $$
  select count(*)::int from public.support_tickets t
   where t.user_id = coalesce(public.view_as_target(), (select auth.uid()))
     and t.last_staff_message_at is not null
     and t.last_staff_message_at > coalesce(
       (select s.last_seen_at from public.support_ticket_seen s
         where s.ticket_id = t.id and s.user_id = coalesce(public.view_as_target(), (select auth.uid()))),
       '-infinity'::timestamptz);
$$;
revoke all on function public.my_support_unread() from public, anon;
grant execute on function public.my_support_unread() to authenticated, service_role;
