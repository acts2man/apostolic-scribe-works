-- Which guided section tours a member has already been shown (or skipped).
-- Keyed by tour id, value is when. The profile's existing owner-only policies cover it.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tours_seen jsonb NOT NULL DEFAULT '{}'::jsonb;
