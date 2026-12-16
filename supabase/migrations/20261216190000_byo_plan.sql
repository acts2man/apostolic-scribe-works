-- Bring-your-own-key plan (invite-only). A flagged member pays the platform fee and uses their own
-- Anthropic key for the writing; our OpenAI-backed features (read aloud, transcription) stay on credits.
-- The key is stored encrypted by the byo-key function (AES-GCM) and is never readable from the
-- browser: the table has RLS on and no policy, and the browser only sees my_byo().

create table if not exists public.byo_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  eligible boolean not null default false,
  key_cipher text,
  key_last4 text,
  key_added_at timestamptz,
  active boolean not null default false,          -- the platform-fee subscription is live
  stripe_subscription_id text,
  updated_at timestamptz not null default now()
);
alter table public.byo_plans enable row level security;
revoke all on public.byo_plans from anon, authenticated;

alter table public.ai_usage_events
  add column if not exists byo boolean not null default false,
  add column if not exists byo_cost_usd numeric;

insert into public.credit_settings (key, value) values ('byo_credits', 25)
  on conflict (key) do nothing;

-- What the browser may know: never the key itself.
create or replace function public.my_byo() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((
    select jsonb_build_object(
      'eligible', b.eligible,
      'has_key', b.key_cipher is not null,
      'last4', b.key_last4,
      'active', b.active,
      'key_added_at', b.key_added_at)
    from public.byo_plans b where b.user_id = auth.uid()
  ), jsonb_build_object('eligible', false, 'has_key', false, 'last4', null, 'active', false, 'key_added_at', null));
$$;
grant execute on function public.my_byo() to authenticated;

-- True when this member's own key pays for this feature: subscription live, key saved, and the
-- feature is one of the writing tools (read aloud and transcription still use our OpenAI account).
create or replace function public.byo_covers(p_user uuid, p_feature text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.byo_plans b
    where b.user_id = p_user and b.eligible and b.active and b.key_cipher is not null)
    and p_feature not in ('read_aloud', 'transcription', 'embedding');
$$;
revoke all on function public.byo_covers(uuid, text) from public, anon, authenticated;

create or replace function public.admin_set_byo(p_user uuid, p_eligible boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'owner')) then
    raise exception 'admins only';
  end if;
  insert into public.byo_plans (user_id, eligible) values (p_user, p_eligible)
    on conflict (user_id) do update set eligible = excluded.eligible, updated_at = now();
end $$;
grant execute on function public.admin_set_byo(uuid, boolean) to authenticated;

create or replace function public.admin_byo_users() returns table (user_id uuid, eligible boolean, has_key boolean, active boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'owner')) then
    raise exception 'admins only';
  end if;
  return query select b.user_id, b.eligible, b.key_cipher is not null, b.active from public.byo_plans b;
end $$;
grant execute on function public.admin_byo_users() to authenticated;

-- spend_credits: when the member's own key pays for a writing tool, nothing is taken from their credits
-- (the rate limit still applies). Inserted just before the balance check.
do $$
declare def text;
begin
  select pg_get_functiondef('public.spend_credits(uuid,text,numeric,text)'::regprocedure) into def;
  if position('byo_covers' in def) = 0 then
    def := replace(def,
      E'  avail_trial := CASE WHEN trial_live THEN b.trial_credits ELSE 0 END;',
      E'  IF public.byo_covers(p_user_id, p_feature) THEN\n    rl := public.credit_rate_hit(p_user_id);\n    IF NOT COALESCE((rl ->> ''ok'')::boolean, false) THEN RETURN rl; END IF;\n    RETURN jsonb_build_object(''ok'', true, ''spent'', 0, ''ledger_id'', NULL, ''byo'', true);\n  END IF;\n\n  avail_trial := CASE WHEN trial_live THEN b.trial_credits ELSE 0 END;');
    execute def;
  end if;
end $$;
