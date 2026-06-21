-- Victory PIN hardening: move PIN storage off the client into a table the client
-- CANNOT read. Only the `victory-pin` edge function (service role) touches it.
--
-- Clean re-set: the old client-side SHA-256 hashes in profiles.victory_pin_hash
-- were readable by the client and trivially brute-forceable. We abandon them —
-- null the column values (kept, not dropped) so no exposed hash remains. Existing
-- users set a new PIN via first-time setup on next entry.

-- ── Server-only credential store ──
CREATE TABLE IF NOT EXISTS public.victory_pin_credentials (
  user_id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_hash        text NOT NULL,            -- PBKDF2-HMAC-SHA256(pin, salt, iterations), hex
  pin_salt        text NOT NULL,            -- per-user random salt, hex
  iterations      integer NOT NULL DEFAULT 100000,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until    timestamptz,              -- throttle window after too many wrong tries
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- RLS ON with NO policies → anon/authenticated get zero access. The edge function
-- uses the service role, which bypasses RLS. The PIN hash never reaches the client.
ALTER TABLE public.victory_pin_credentials ENABLE ROW LEVEL SECURITY;

-- Belt-and-suspenders: strip the default table grants too, so the hash is
-- unreachable from the REST API even if a policy is ever added by mistake.
REVOKE ALL ON public.victory_pin_credentials FROM anon, authenticated;

CREATE TRIGGER update_victory_pin_credentials_updated_at
  BEFORE UPDATE ON public.victory_pin_credentials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ── Clean re-set: abandon the old exposed client-side hashes ──
UPDATE public.profiles SET victory_pin_hash = NULL WHERE victory_pin_hash IS NOT NULL;

-- ── Reload PostgREST's schema cache for the new table ──
NOTIFY pgrst, 'reload schema';
