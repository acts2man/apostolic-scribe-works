-- Walk in Victory redesign (2026-12-18, owner-approved).
-- The daily check-in records each gate (held / slipped / not tested) with the
-- member's optional notes, and notes on prayer, the Word and fasting.
-- Older days keep their `marks`; the app reads those as before.
ALTER TABLE public.victory_watches
  ADD COLUMN IF NOT EXISTS gates jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS prayer_detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS word_detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS fast_detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS day_note text;

COMMENT ON COLUMN public.victory_watches.gates IS
  'Daily check-in: {gate: {v: held|slip|none, foes[], came, hard, how, improve}}. Private to the member.';
