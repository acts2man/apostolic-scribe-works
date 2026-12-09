-- ─────────────────────────────────────────────────────────────────────────────
-- Admin access to subscriptions, for the admin dashboard's user detail view.
--
-- SELECT lets the dashboard show each user's plan, billing period and
-- generation usage. UPDATE lets an admin change a user's plan from the
-- dashboard.
--
-- NOTE: changing the plan here changes ACCESS inside the app only. It does not
-- create, alter or cancel anything in Stripe. Comping an account does not stop
-- an existing Stripe charge, and downgrading does not issue a refund — those
-- are still done in the Stripe dashboard.
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "Admins can view all subscriptions" ON public.subscriptions;
CREATE POLICY "Admins can view all subscriptions"
  ON public.subscriptions FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update any subscription" ON public.subscriptions;
CREATE POLICY "Admins can update any subscription"
  ON public.subscriptions FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ─────────────────────────────────────────────────────────────────────────────
-- Close a self-upgrade hole.
--
-- "Users can update their own subscription" allowed any signed-in user to UPDATE
-- their own subscriptions row. RLS restricts which ROWS may be written, not
-- which COLUMNS, so a user could set their own `plan` to 'minister_plus' and
-- raise `sermon_generations_limit` without paying.
--
-- Nothing legitimate relies on it: no client code writes to this table. The
-- only writer is the check-subscription edge function, which uses the service
-- role and bypasses RLS entirely. Dropping the policy therefore closes the hole
-- without affecting signup, checkout or plan sync.
-- ─────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can update their own subscription" ON public.subscriptions;
