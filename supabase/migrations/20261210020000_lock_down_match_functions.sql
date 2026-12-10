-- ─────────────────────────────────────────────────────────────────────────────
-- Close public access to the pgvector match functions.
--
-- All three are SECURITY DEFINER, so they run with the owner's rights and RLS
-- does not apply inside them. Each filters with:
--
--     AND (p_user_id IS NULL OR <table>.user_id = p_user_id)
--
-- p_user_id DEFAULTS TO NULL. Called without it, the filter disappears and the
-- function returns every row in the table, for every user. Both `anon` and
-- `authenticated` could execute them.
--
-- In practice that meant anyone able to reach the API — signed in or not —
-- could read every preacher's sermon corpus, and every user's Victory
-- check-ins and private Victory notes, which are personal spiritual records.
--
-- Nothing legitimate is lost by revoking. These are called only from edge
-- functions (context-interpreter, generate-sermon, simple-generate,
-- voice-coach and others), which use the service role and bypass GRANTs
-- entirely. No client code calls them: the app has no .rpc() call to any of
-- the three.
-- ─────────────────────────────────────────────────────────────────────────────

REVOKE EXECUTE ON FUNCTION public.match_knowledge_base(extensions.vector, double precision, integer, uuid) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.match_victory_checkins(extensions.vector, double precision, integer, uuid) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.match_victory_knowledge_base(extensions.vector, double precision, integer, uuid) FROM anon, authenticated;

-- Deliberately NOT revoked here:
--
--   has_role(uuid, text) — called inside 24 RLS policy expressions, which are
--   evaluated with the querying user's privileges. Revoking EXECUTE from
--   `authenticated` would break every admin policy that depends on it, and
--   could turn anon reads on those tables into errors rather than empty
--   results. It also leaks nothing: it answers only "does this user hold this
--   role", for an id the caller already has.
--
--   handle_new_user() and handle_new_user_subscription() — trigger functions.
--   PostgreSQL does not check EXECUTE when a trigger fires, so revoking would
--   not break signup; but it gains nothing either, because calling a trigger
--   function directly raises "trigger functions can only be called as
--   triggers" before it can touch a row. The advisor flags these generically.
