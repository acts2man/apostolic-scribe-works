-- View As, part 2 (owner, 2026-12-16): an admin viewing as a member may now EDIT that
-- member's account, and every edit is logged. This reverses the read-only rule of
-- 20261216200000_admin_view_as.sql for the member's own records only.
--
-- How it is enforced
--   * The admin's JWT still never changes. Writes are allowed only when the request
--     carries a valid x-view-as header: public.view_as_target() re-checks on every
--     statement that the caller is an admin or owner, the session is theirs, open and
--     under 12 hours old. The admin is never "acting as" the member: auth.uid() stays
--     the admin, and each change is recorded against the admin in impersonation_edits.
--   * Edits reach ONLY rows whose user_id is the viewed member.
--   * Still closed while viewing: Walk in Victory (victory_*, sealed behind the member's
--     PIN), the PIN itself (profiles.victory_pin_hash, victory_pin_credentials), the
--     own-key plan, roles, credits, billing and usage records, and job rows. The
--     browser also keeps every edge function closed (AI, credits, Stripe, PIN).
--
-- Also: profiles.ministerial_title (Pastor, Bishop, Evangelist…), used with the last
-- name in the Overview greeting.

alter table public.profiles add column if not exists ministerial_title text;
comment on column public.profiles.ministerial_title is
  'Ministerial title shown before the last name (Pastor, Bishop, Evangelist, Elder…). Null = none.';

-- A name stored as "Pastor Zotzman" carries its title: move it into the new column.
update public.profiles p
   set ministerial_title = initcap(split_part(trim(p.display_name), ' ', 1))
 where p.ministerial_title is null
   and lower(split_part(trim(coalesce(p.display_name, '')), ' ', 1)) in
       ('pastor','bishop','apostle','elder','evangelist','prophet','minister','reverend','rev.','deacon','missionary','overseer','prophetess','evangelist');

-- ---------------------------------------------------------------- edit log
create table if not exists public.impersonation_edits (
  id bigserial primary key,
  log_id uuid,
  actor_user_id uuid not null,
  target_user_id uuid not null,
  table_name text not null,
  action text not null,
  row_id text,
  changes jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);
create index if not exists impersonation_edits_log_idx on public.impersonation_edits (log_id, at);
alter table public.impersonation_edits enable row level security;
revoke all on public.impersonation_edits from anon;
revoke insert, update, delete on public.impersonation_edits from authenticated;
grant select on public.impersonation_edits to authenticated;
drop policy if exists impersonation_edits_admin_read on public.impersonation_edits;
create policy impersonation_edits_admin_read on public.impersonation_edits
  for select to authenticated using ((select public._can_impersonate()));

-- A short, readable form of one value for the log.
create or replace function public._va_short(v jsonb)
returns jsonb
language sql
immutable
as $$
  select case
    when v is null then null
    when jsonb_typeof(v) = 'string' and length(v #>> '{}') > 300 then to_jsonb(left(v #>> '{}', 300) || '…')
    when jsonb_typeof(v) in ('object', 'array') and length(v::text) > 300 then to_jsonb('[' || jsonb_typeof(v) || ', ' || length(v::text) || ' characters]')
    else v
  end;
$$;

-- Records who changed what, for writes made during View As. Exits at once otherwise.
create or replace function public.log_view_as_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_log uuid;
  v_old jsonb;
  v_new jsonb;
  v_changes jsonb := '{}'::jsonb;
  k text;
begin
  if not public.view_as_requested() then return null; end if;
  v_target := public.view_as_target();
  if v_target is null then return null; end if;
  begin
    v_log := (nullif(current_setting('request.headers', true), '')::json ->> 'x-view-as')::uuid;
  exception when others then v_log := null; end;

  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;

  for k in select jsonb_object_keys(coalesce(v_new, v_old)) loop
    continue when k in ('updated_at', 'created_at') or k like '%embedding%' or k like '%hash%' or k like '%cipher%';
    if tg_op = 'UPDATE' and (v_old -> k) is not distinct from (v_new -> k) then continue; end if;
    if tg_op = 'INSERT' and (v_new -> k) = 'null'::jsonb then continue; end if;
    v_changes := v_changes || jsonb_build_object(k, jsonb_strip_nulls(jsonb_build_object(
      'from', public._va_short(v_old -> k), 'to', public._va_short(v_new -> k))));
  end loop;
  if tg_op = 'UPDATE' and v_changes = '{}'::jsonb then return null; end if;

  insert into public.impersonation_edits (log_id, actor_user_id, target_user_id, table_name, action, row_id, changes)
  values (v_log, auth.uid(), v_target, tg_table_name, lower(tg_op),
          coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'user_id', v_old ->> 'user_id'), v_changes);
  return null;
end;
$$;

-- The Victory PIN is never changed through View As.
create or replace function public.view_as_guard_profiles()
returns trigger
language plpgsql
as $$
begin
  if public.view_as_requested() and new.victory_pin_hash is distinct from old.victory_pin_hash then
    raise exception 'The Victory PIN cannot be changed while viewing as a member' using errcode = '42501';
  end if;
  return new;
end;
$$;
drop trigger if exists view_as_guard_profiles on public.profiles;
create trigger view_as_guard_profiles before update on public.profiles
  for each row execute function public.view_as_guard_profiles();

-- ---------------------------------------------------------------- policies, rebuilt
do $$
declare
  t record;
  -- Never readable while viewing.
  sealed text[] := array['byo_plans', 'victory_pin_credentials'];
  -- Readable while viewing, never editable: roles, money, usage, jobs, errors.
  read_only text[] := array['user_roles', 'credit_balances', 'credit_ledger', 'subscriptions',
                            'ai_usage_events', 'ai_jobs', 'ai_job_sections', 'app_errors',
                            -- Help desk: answered from Admin -> Support; its triggers stamp the caller.
                            'support_tickets', 'support_messages', 'support_attachments', 'support_ticket_seen'];
  writable boolean;
  readable boolean;
begin
  for t in
    select c.relname,
           exists (select 1 from pg_attribute a
                    where a.attrelid = c.oid and a.attname = 'user_id' and not a.attisdropped) as has_uid
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
       and c.relname not in ('impersonation_log', 'impersonation_edits')
  loop
    readable := t.has_uid and t.relname <> 'user_roles' and not (t.relname = any (sealed)) and t.relname not like 'victory\_%';
    writable := readable and not (t.relname = any (read_only));

    execute format('drop policy if exists "View As: viewed member only, read-only" on public.%I', t.relname);
    execute format('drop policy if exists "View As: no deletes" on public.%I', t.relname);
    execute format('drop policy if exists "View As: read the viewed member" on public.%I', t.relname);
    execute format('drop policy if exists "View As: only the viewed member" on public.%I', t.relname);
    execute format('drop policy if exists "View As: deletes only the viewed member" on public.%I', t.relname);
    execute format('drop policy if exists "View As: admin edits the viewed member" on public.%I', t.relname);
    execute format('drop trigger if exists view_as_log_edit on public.%I', t.relname);

    -- Restrictive: while viewing, only the member's rows, and writes only where allowed.
    if t.has_uid and t.relname <> 'user_roles' then
      execute format($p$create policy "View As: only the viewed member" on public.%I
        as restrictive for all to authenticated
        using (not (select public.view_as_requested()) or user_id = (select public.view_as_target()))
        with check (not (select public.view_as_requested())%s)$p$,
        t.relname, case when writable then ' or user_id = (select public.view_as_target())' else '' end);
    else
      execute format($p$create policy "View As: only the viewed member" on public.%I
        as restrictive for all to authenticated
        using (true)
        with check (not (select public.view_as_requested()))$p$, t.relname);
    end if;

    execute format($p$create policy "View As: deletes only the viewed member" on public.%I
      as restrictive for delete to authenticated
      using (not (select public.view_as_requested())%s)$p$,
      t.relname, case when writable then ' or user_id = (select public.view_as_target())' else '' end);

    if readable then
      execute format($p$create policy "View As: read the viewed member" on public.%I
        as permissive for select to authenticated
        using (user_id = (select public.view_as_target()))$p$, t.relname);
    end if;

    if writable then
      execute format($p$create policy "View As: admin edits the viewed member" on public.%I
        as permissive for all to authenticated
        using (user_id = (select public.view_as_target()))
        with check (user_id = (select public.view_as_target()))$p$, t.relname);
      execute format($p$create trigger view_as_log_edit after insert or update or delete on public.%I
        for each row execute function public.log_view_as_edit()$p$, t.relname);
    end if;
  end loop;
end;
$$;
