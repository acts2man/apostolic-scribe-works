-- Admin "View As": an admin can look at the app exactly as one member sees it,
-- read-only, with every session written to an audit log.
--
-- How it works
--   * The admin's sign-in (JWT) never changes. auth.uid() is always the admin.
--   * While viewing, the browser adds one header to every database request:
--     x-view-as: <impersonation_log.id>. The server turns that into the member's
--     id with view_as_target(), and only if the log row belongs to this admin, is
--     still open, is recent, and the caller is still an admin.
--   * Every public table with RLS gets three policies:
--       - a RESTRICTIVE one: while the header is present, only the viewed member's
--         rows are visible (so the admin's own rows, and the rows other admin
--         policies expose, do not mix in), and nothing can be inserted or updated;
--       - a RESTRICTIVE one that blocks deletes while the header is present;
--       - a PERMISSIVE one that lets the admin read the viewed member's rows.
--     Without the header none of this changes anything.
--   * Private, PIN-locked or secret tables get only the restrictive ones, so the
--     admin sees nothing there while viewing: Walk in Victory (the member's own
--     PIN keeps it sealed), the PIN credentials, the own-key plan (encrypted key).
--     user_roles is left alone so the admin's own role checks keep working.
--   * A header that does not resolve (expired, ended, someone else's, demoted
--     admin) shows nothing and still blocks writes: it fails closed.
--
-- A table created after this migration does not get these policies. The browser
-- also blocks every write while viewing (src/lib/viewAs.ts), but add the three
-- policies to any new user-owned table (see the loop at the bottom).

-- ---------------------------------------------------------------- audit log
create table if not exists public.impersonation_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null,
  actor_email text,
  target_user_id uuid not null,
  target_email text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  pages_viewed jsonb not null default '[]'::jsonb,
  ip_address text,
  user_agent text
);
create index if not exists impersonation_log_actor_idx on public.impersonation_log (actor_user_id, started_at desc);
create index if not exists impersonation_log_started_idx on public.impersonation_log (started_at desc);

alter table public.impersonation_log enable row level security;
revoke all on public.impersonation_log from anon;
revoke insert, update, delete on public.impersonation_log from authenticated;
grant select on public.impersonation_log to authenticated;

-- ---------------------------------------------------------------- predicates
-- Who may view as someone else: an admin or the owner. Read from user_roles on
-- the server; nothing the browser says is trusted.
create or replace function public._can_impersonate()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
     and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'owner'));
$$;
revoke all on function public._can_impersonate() from public, anon;
grant execute on function public._can_impersonate() to authenticated;

drop policy if exists impersonation_log_admin_read on public.impersonation_log;
create policy impersonation_log_admin_read on public.impersonation_log
  for select to authenticated using ((select public._can_impersonate()));

-- True when this request carries the View As header at all (valid or not).
create or replace function public.view_as_requested()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(
    (nullif(current_setting('request.headers', true), '')::json ->> 'x-view-as') <> '',
    false);
$$;
grant execute on function public.view_as_requested() to anon, authenticated, service_role;

-- The member being viewed in this request, or null.
create or replace function public.view_as_target()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_raw text;
  v_log uuid;
  v_target uuid;
begin
  if auth.uid() is null then return null; end if;
  v_raw := nullif(current_setting('request.headers', true), '')::json ->> 'x-view-as';
  if v_raw is null or v_raw = '' then return null; end if;
  begin
    v_log := v_raw::uuid;
  exception when others then
    return null;
  end;
  select l.target_user_id into v_target
    from public.impersonation_log l
   where l.id = v_log
     and l.actor_user_id = auth.uid()
     and l.ended_at is null
     and l.started_at > now() - interval '12 hours';
  if v_target is null or not public._can_impersonate() then return null; end if;
  return v_target;
end;
$$;
revoke all on function public.view_as_target() from public, anon;
grant execute on function public.view_as_target() to authenticated, service_role;

-- Whose account this request is about: the viewed member while viewing, else the
-- caller. Null when a View As header is present but does not resolve.
create or replace function public.effective_uid()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select case when public.view_as_requested() then public.view_as_target() else auth.uid() end;
$$;
revoke all on function public.effective_uid() from public, anon;
grant execute on function public.effective_uid() to authenticated, service_role;

-- ---------------------------------------------------------------- server API
create or replace function public.list_impersonation_candidates()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public._can_impersonate() then
    return jsonb_build_object('error', 'not_authorized');
  end if;
  return jsonb_build_object('users', coalesce((
    select jsonb_agg(x order by lower(coalesce(x->>'full_name', x->>'email')))
      from (
        select jsonb_build_object(
          'id', u.id,
          'email', u.email,
          'full_name', coalesce(nullif(p.display_name, ''), u.raw_user_meta_data ->> 'display_name', u.email),
          'avatar_url', p.avatar_url,
          'role', p.role,
          'plan', coalesce(s.plan, 'free'),
          'is_admin', public.has_role(u.id, 'admin') or public.has_role(u.id, 'owner')
        ) as x
          from auth.users u
          left join public.profiles p on p.user_id = u.id
          left join public.subscriptions s on s.user_id = u.id
         where u.id <> auth.uid()
           and u.deleted_at is null
      ) q
  ), '[]'::jsonb));
end;
$$;

create or replace function public.get_impersonation_context(p_target_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v jsonb;
begin
  if auth.uid() is null or not public._can_impersonate() then
    return jsonb_build_object('error', 'not_authorized');
  end if;
  if p_target_id = auth.uid() then
    return jsonb_build_object('error', 'cannot_impersonate_self');
  end if;
  select jsonb_build_object(
      'id', u.id,
      'email', u.email,
      'full_name', coalesce(nullif(p.display_name, ''), u.raw_user_meta_data ->> 'display_name', u.email),
      'display_name', p.display_name,
      'avatar_url', p.avatar_url,
      'role', p.role,
      'onboarding_completed', coalesce(p.onboarding_completed, false),
      'plan', coalesce(s.plan, 'free'),
      'is_admin', public.has_role(u.id, 'admin') or public.has_role(u.id, 'owner'))
    into v
    from auth.users u
    left join public.profiles p on p.user_id = u.id
    left join public.subscriptions s on s.user_id = u.id
   where u.id = p_target_id and u.deleted_at is null;
  if v is null then
    return jsonb_build_object('error', 'target_not_found');
  end if;
  return jsonb_build_object('target', v);
end;
$$;

create or replace function public.start_impersonation(p_target_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_actor_email text;
  v_target record;
  v_log uuid;
  v_headers json;
begin
  if auth.uid() is null or not public._can_impersonate() then
    return jsonb_build_object('error', 'not_authorized');
  end if;
  if p_target_id is null or p_target_id = auth.uid() then
    return jsonb_build_object('error', 'cannot_impersonate_self');
  end if;
  select u.id, u.email, coalesce(nullif(p.display_name, ''), u.email) as full_name
    into v_target
    from auth.users u left join public.profiles p on p.user_id = u.id
   where u.id = p_target_id and u.deleted_at is null;
  if v_target.id is null then
    return jsonb_build_object('error', 'target_not_found');
  end if;
  select email into v_actor_email from auth.users where id = auth.uid();
  v_headers := nullif(current_setting('request.headers', true), '')::json;

  -- One session at a time per admin: close any that were left open.
  update public.impersonation_log set ended_at = now()
   where actor_user_id = auth.uid() and ended_at is null;

  insert into public.impersonation_log (actor_user_id, actor_email, target_user_id, target_email, ip_address, user_agent)
  values (auth.uid(), v_actor_email, v_target.id, v_target.email,
          left(split_part(coalesce(v_headers ->> 'x-forwarded-for', v_headers ->> 'x-real-ip', ''), ',', 1), 100),
          left(v_headers ->> 'user-agent', 500))
  returning id into v_log;

  return jsonb_build_object('log_id', v_log,
    'target', jsonb_build_object('id', v_target.id, 'email', v_target.email, 'full_name', v_target.full_name));
end;
$$;

create or replace function public.stop_impersonation(p_log_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return jsonb_build_object('error', 'not_authorized');
  end if;
  -- Idempotent: a second stop changes nothing. No admin check, so an admin who
  -- was demoted can still close their own open session.
  update public.impersonation_log set ended_at = now()
   where id = p_log_id and actor_user_id = auth.uid() and ended_at is null;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.log_impersonation_page_view(p_log_id uuid, p_path text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public._can_impersonate() then
    return jsonb_build_object('error', 'not_authorized');
  end if;
  -- Only the path: anything after ? or # is dropped here as well as in the browser.
  update public.impersonation_log
     set pages_viewed = coalesce(pages_viewed, '[]'::jsonb)
         || jsonb_build_array(jsonb_build_object('path', left(split_part(split_part(coalesce(p_path, ''), '?', 1), '#', 1), 500), 'at', now()))
   where id = p_log_id
     and actor_user_id = auth.uid()
     and ended_at is null
     and jsonb_array_length(coalesce(pages_viewed, '[]'::jsonb)) < 1000;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.list_impersonation_candidates() from public, anon;
revoke all on function public.get_impersonation_context(uuid) from public, anon;
revoke all on function public.start_impersonation(uuid) from public, anon;
revoke all on function public.stop_impersonation(uuid) from public, anon;
revoke all on function public.log_impersonation_page_view(uuid, text) from public, anon;
grant execute on function public.list_impersonation_candidates() to authenticated;
grant execute on function public.get_impersonation_context(uuid) to authenticated;
grant execute on function public.start_impersonation(uuid) to authenticated;
grant execute on function public.stop_impersonation(uuid) to authenticated;
grant execute on function public.log_impersonation_page_view(uuid, text) to authenticated;

-- ---------------------------------------------------------------- "my_*" reads follow the viewed member
create or replace function public.my_credits()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case when public.effective_uid() is null then null else public.credit_summary(public.effective_uid()) end;
$$;

create or replace function public.my_byo()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select jsonb_build_object(
      'eligible', b.eligible,
      'has_key', b.key_cipher is not null,
      'last4', b.key_last4,
      'active', b.active,
      'key_added_at', b.key_added_at)
    from public.byo_plans b where b.user_id = public.effective_uid()
  ), jsonb_build_object('eligible', false, 'has_key', false, 'last4', null, 'active', false, 'key_added_at', null));
$$;

create or replace function public.voice_corpus_overview()
returns table(id uuid, title text, chars integer, score numeric, components jsonb, voice_rank integer, created_at timestamptz)
language sql
stable
set search_path = public
as $$
  select s.id, s.title, s.chars, s.score, s.components, k.voice_rank, k.created_at
  from public.score_voice_corpus(public.effective_uid()) s
  join public.knowledge_base_entries k on k.id = s.id
  where public.effective_uid() is not null
  order by k.voice_rank nulls last, s.score desc;
$$;

-- ---------------------------------------------------------------- policies on every table
do $$
declare
  t record;
  sealed text[] := array['byo_plans', 'victory_pin_credentials'];
begin
  for t in
    select c.relname,
           exists (select 1 from pg_attribute a
                    where a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped) as has_uid
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
       and c.relname <> 'impersonation_log'
  loop
    execute format('drop policy if exists "View As: viewed member only, read-only" on public.%I', t.relname);
    execute format('drop policy if exists "View As: no deletes" on public.%I', t.relname);
    execute format('drop policy if exists "View As: read the viewed member" on public.%I', t.relname);

    if t.has_uid and t.relname <> 'user_roles' then
      execute format($p$create policy "View As: viewed member only, read-only" on public.%I
        as restrictive for all to authenticated
        using (not (select public.view_as_requested()) or user_id = (select public.view_as_target()))
        with check (not (select public.view_as_requested()))$p$, t.relname);
    else
      execute format($p$create policy "View As: viewed member only, read-only" on public.%I
        as restrictive for all to authenticated
        using (true)
        with check (not (select public.view_as_requested()))$p$, t.relname);
    end if;

    execute format($p$create policy "View As: no deletes" on public.%I
      as restrictive for delete to authenticated
      using (not (select public.view_as_requested()))$p$, t.relname);

    if t.has_uid and t.relname <> 'user_roles'
       and not (t.relname = any (sealed))
       and t.relname not like 'victory\_%' then
      execute format($p$create policy "View As: read the viewed member" on public.%I
        as permissive for select to authenticated
        using (user_id = (select public.view_as_target()))$p$, t.relname);
    end if;
  end loop;
end;
$$;
