-- Entitlements belong in the database, not in a hardcoded email comparison.
--
-- The owner is structurally different from every other user: no Stripe
-- subscription, no limits. Until now that was expressed as a literal comparison
-- against the owner's email address, repeated in four places across the frontend
-- and the edge functions. That is fine for a single-owner app and wrong for a
-- product: it cannot be granted, revoked or transferred, it is invisible to the
-- database, and it silently breaks if the owner ever changes their email address.
--
-- `owner` is deliberately separate from `admin`. admin = can see the dashboard.
-- owner = unlimited entitlement without billing. Today one account holds both;
-- keeping them distinct means a future admin can be added without granting them
-- free unlimited generation.
INSERT INTO public.user_roles (user_id, role)
SELECT '69558ec4-5821-4f48-8f80-a28cc57f7a58'::uuid, 'owner'
WHERE NOT EXISTS (
  SELECT 1 FROM public.user_roles
  WHERE user_id = '69558ec4-5821-4f48-8f80-a28cc57f7a58'::uuid AND role = 'owner'
);

-- Stop the same role being granted twice to one user.
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_id_role_key
  ON public.user_roles (user_id, role);
