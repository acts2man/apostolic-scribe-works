-- Profile consolidation (Victory only): make victory_profiles the canonical
-- per-user profile. Additive + NON-DESTRUCTIVE — spiritual_profiles is left
-- fully intact as a backup and is not dropped.
--
-- Step 1 adds the spiritual_profiles fields that have no equivalent in
-- victory_profiles, using the SAME column types as the source so the consumers
-- that read them (victory-assist) and write them (the Spiritual Profile tab)
-- need only a table-name change, no logic change.
--
-- Steps 2-3 backfill victory_profiles from spiritual_profiles, merged by user_id,
-- WITHOUT overwriting any data already present in victory_profiles (gap-only).
--
-- NOTE on battle_areas: it is added as its own column (not merged into the
-- existing weakness_areas) so victory-assist's `profile.battle_areas` read and the
-- tab's `battle_areas` write stay byte-for-byte the same after the table swap.
-- Collapsing battle_areas <-> weakness_areas is deferred to its own reviewed task.

-- ── 1) Add the missing columns (same types/defaults as spiritual_profiles) ──
ALTER TABLE public.victory_profiles
  ADD COLUMN IF NOT EXISTS battle_areas       text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS recurring_patterns jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS growth_areas       text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS identity_themes    text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS trigger_patterns   jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS scripture_history  jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS prayer_focuses     jsonb  NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS disciplines        text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS pain_points        text[] NOT NULL DEFAULT '{}';

-- ── 2) Seed users who have a spiritual_profiles row but NO victory_profiles row ──
INSERT INTO public.victory_profiles (
  user_id, battle_areas, recurring_patterns, growth_areas, identity_themes,
  trigger_patterns, scripture_history, prayer_focuses, disciplines, pain_points, strengths
)
SELECT
  sp.user_id, sp.battle_areas, sp.recurring_patterns, sp.growth_areas, sp.identity_themes,
  sp.trigger_patterns, sp.scripture_history, sp.prayer_focuses, sp.disciplines, sp.pain_points,
  to_jsonb(sp.strengths)
FROM public.spiritual_profiles sp
WHERE NOT EXISTS (
  SELECT 1 FROM public.victory_profiles vp WHERE vp.user_id = sp.user_id
);

-- ── 3) For users with BOTH rows, fill ONLY gaps — never overwrite existing data ──
-- The 9 columns above were just added (every row holds its default), so they are
-- filled from spiritual_profiles. The pre-existing strengths is filled only when
-- it is still the empty default, so builder-extracted strengths are never clobbered.
UPDATE public.victory_profiles vp
SET
  battle_areas       = CASE WHEN vp.battle_areas       = '{}'::text[]  THEN sp.battle_areas       ELSE vp.battle_areas END,
  recurring_patterns = CASE WHEN vp.recurring_patterns = '[]'::jsonb   THEN sp.recurring_patterns ELSE vp.recurring_patterns END,
  growth_areas       = CASE WHEN vp.growth_areas       = '{}'::text[]  THEN sp.growth_areas       ELSE vp.growth_areas END,
  identity_themes    = CASE WHEN vp.identity_themes    = '{}'::text[]  THEN sp.identity_themes    ELSE vp.identity_themes END,
  trigger_patterns   = CASE WHEN vp.trigger_patterns   = '[]'::jsonb   THEN sp.trigger_patterns   ELSE vp.trigger_patterns END,
  scripture_history  = CASE WHEN vp.scripture_history  = '[]'::jsonb   THEN sp.scripture_history  ELSE vp.scripture_history END,
  prayer_focuses     = CASE WHEN vp.prayer_focuses     = '[]'::jsonb   THEN sp.prayer_focuses     ELSE vp.prayer_focuses END,
  disciplines        = CASE WHEN vp.disciplines        = '{}'::text[]  THEN sp.disciplines        ELSE vp.disciplines END,
  pain_points        = CASE WHEN vp.pain_points        = '{}'::text[]  THEN sp.pain_points        ELSE vp.pain_points END,
  strengths          = CASE WHEN vp.strengths          = '[]'::jsonb   THEN to_jsonb(sp.strengths) ELSE vp.strengths END
FROM public.spiritual_profiles sp
WHERE vp.user_id = sp.user_id;

-- ── 4) Reload PostgREST's schema cache so the new columns are writable via REST ──
-- (the Spiritual Profile tab writes battle_areas/growth_areas/etc. by name).
NOTIFY pgrst, 'reload schema';
