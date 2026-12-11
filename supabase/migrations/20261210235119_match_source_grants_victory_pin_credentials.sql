-- The source grants this table only to postgres and service_role. Supabase's default
-- privileges additionally granted anon and authenticated here, which is wider than the
-- source. RLS is enabled with zero policies (deliberate — this table is written only by
-- the victory-pin edge function with the service role), so access is already denied in
-- practice. This removes the redundant grant so the table's protection does not rest on
-- RLS alone, and so the target matches the source exactly before any data is loaded.
REVOKE ALL ON public.victory_pin_credentials FROM anon, authenticated;
