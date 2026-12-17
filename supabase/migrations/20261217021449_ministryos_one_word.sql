-- The brand is "MinistryOS", one word (owner, 2026-12-17).
-- Staff replies with no name were stamped "Ministry OS Support"; stamp "MinistryOS Support" instead,
-- and correct any rows already stored with the two-word name.
CREATE OR REPLACE FUNCTION public.support_message_before_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  uid uuid := (select auth.uid());
begin
  if uid is not null then
    new.author_id := uid;
    if public.is_support_admin() then
      if new.author_kind = 'user' then new.author_kind := 'staff'; end if;
      if new.author_kind = 'staff' and coalesce(new.author_name, '') = '' then new.author_name := 'MinistryOS Support'; end if;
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
$function$;

UPDATE public.support_messages SET author_name = 'MinistryOS Support' WHERE author_name ~* '^ministry\s+os support$';
