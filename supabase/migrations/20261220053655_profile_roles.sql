-- "How will you use MinistryOS?" takes every answer that fits (owner, 2026-12-20): a minister may
-- also teach and be growing in their walk. profiles.role stays the first of them, so everything
-- that reads role keeps working; roles holds the whole answer.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS roles text[] NOT NULL DEFAULT '{}';

UPDATE public.profiles SET roles = ARRAY[role]
 WHERE role IS NOT NULL AND role <> '' AND cardinality(roles) = 0;
