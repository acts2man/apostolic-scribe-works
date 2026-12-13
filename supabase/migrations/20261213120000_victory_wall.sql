-- ═══════════════════════════════════════════════════════════════════════════
-- Walk in Victory — "Rebuild the Wall" (Proverbs 25:28)
--
-- New tables only. Nothing existing is altered, dropped or migrated: the five-area
-- walk (victory_area_*), the foundation (victory_knowledge_base, victory_profiles,
-- victory_entries) and the PIN stay exactly as they are.
--
--   victory_watches         one nightly watch per user per local date
--   victory_field_manuals   the Armory's approved field manuals (shared, admin-written)
--   victory_drill_progress  sword-drill progress per user, enemy and verse
--   victory_fasts           a fast the user has set against a gate
--   victory_assemblies      the monthly assembly answers (ministry, submission)
--
-- Everything the screens show — stones, cracks and repairs, the weakest gate,
-- the morning charge, the night ride — is COMPUTED in the client
-- (src/lib/victoryWall.ts) from victory_watches. Nothing derived is stored, so
-- there is nothing to drift out of step with the watches themselves.
--
-- Idempotent: every statement is IF NOT EXISTS / DROP ... IF EXISTS / ON CONFLICT.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────
-- 1) The nightly watch
--    `marks` holds what came, one object per enemy:
--      { "enemy": "The tongue", "gate": "mouth", "verdict": "held" | "through",
--        "when": "Morning" | "Afternoon" | "Evening" | "Night",
--        "where": "Home" | "Work" | "Church" | "Out" | "Online", "line": "…" }
--    A row with sealed_at IS NULL is today's draft (prayer logged in the morning,
--    the Word read). Only sealed rows lay stones.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.victory_watches (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  watch_date        date NOT NULL,
  marks             jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(marks) = 'array'),
  nothing_came      boolean NOT NULL DEFAULT false,
  thanks            text,
  prayer_minutes    integer CHECK (prayer_minutes IS NULL OR (prayer_minutes >= 0 AND prayer_minutes <= 1440)),
  prayer_when       text CHECK (prayer_when IS NULL OR prayer_when IN ('Morning','Afternoon','Evening','Night')),
  prayed_in_spirit  boolean NOT NULL DEFAULT false,
  prayer_note       text,
  word_read         text,
  word_said         text,
  word_answers      jsonb NOT NULL DEFAULT '{}'::jsonb,
  fasted            boolean NOT NULL DEFAULT false,
  sealed_line       text,
  sealed_at         timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT victory_watches_user_date_key UNIQUE (user_id, watch_date)
);
-- The unique constraint already indexes (user_id, watch_date); this one serves
-- the "most recent first" reads.
CREATE INDEX IF NOT EXISTS victory_watches_user_date_desc_idx
  ON public.victory_watches (user_id, watch_date DESC);

ALTER TABLE public.victory_watches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own watches" ON public.victory_watches;
CREATE POLICY "Users can view their own watches"
  ON public.victory_watches FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own watches" ON public.victory_watches;
CREATE POLICY "Users can insert their own watches"
  ON public.victory_watches FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own watches" ON public.victory_watches;
CREATE POLICY "Users can update their own watches"
  ON public.victory_watches FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own watches" ON public.victory_watches;
CREATE POLICY "Users can delete their own watches"
  ON public.victory_watches FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS update_victory_watches_updated_at ON public.victory_watches;
CREATE TRIGGER update_victory_watches_updated_at
  BEFORE UPDATE ON public.victory_watches
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─────────────────────────────────────────────────────────────
-- 2) Field manuals — written and approved, never generated.
--    Shared and readable by every signed-in user; written only by admins
--    (same pattern as victory_area_teachings) or the service role.
--    verses: [{ "ref": "Psalm 141:3", "text": "…" }]  (KJV)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.victory_field_manuals (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enemy          text NOT NULL UNIQUE,
  gate           text NOT NULL CHECK (gate IN ('eyes','ears','mouth','mind','company')),
  is_written     boolean NOT NULL DEFAULT false,
  lie            text,
  practice       text,
  verses         jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(verses) = 'array'),
  display_order  integer NOT NULL DEFAULT 0,
  is_published   boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.victory_field_manuals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can read field manuals" ON public.victory_field_manuals;
CREATE POLICY "Authenticated can read field manuals"
  ON public.victory_field_manuals FOR SELECT TO authenticated
  USING (true);
DROP POLICY IF EXISTS "Admins can insert field manuals" ON public.victory_field_manuals;
CREATE POLICY "Admins can insert field manuals"
  ON public.victory_field_manuals FOR INSERT TO authenticated
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS "Admins can update field manuals" ON public.victory_field_manuals;
CREATE POLICY "Admins can update field manuals"
  ON public.victory_field_manuals FOR UPDATE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS "Admins can delete field manuals" ON public.victory_field_manuals;
CREATE POLICY "Admins can delete field manuals"
  ON public.victory_field_manuals FOR DELETE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));

DROP TRIGGER IF EXISTS update_victory_field_manuals_updated_at ON public.victory_field_manuals;
CREATE TRIGGER update_victory_field_manuals_updated_at
  BEFORE UPDATE ON public.victory_field_manuals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed: the six manuals written in the approved design, and the other ten enemies
-- as unwritten rows so the Armory can say "not written yet" honestly.
-- ON CONFLICT DO NOTHING: re-running never overwrites a manual an admin has edited.
INSERT INTO public.victory_field_manuals (enemy, gate, is_written, lie, practice, verses, display_order) VALUES
  ('Lust', 'eyes', true,
   '“It’s only looking.”',
   'Decide at the gate, not in the room. Name tonight what you will not set before your eyes tomorrow, and where it usually finds you.',
   '[{"ref":"Job 31:1","text":"I made a covenant with mine eyes; why then should I think upon a maid?"},
     {"ref":"Psalm 101:3","text":"I will set no wicked thing before mine eyes:"},
     {"ref":"1 Corinthians 10:13","text":"There hath no temptation taken you but such as is common to man: but God is faithful, who will not suffer you to be tempted above that ye are able; but will with the temptation also make a way to escape, that ye may be able to bear it."}]'::jsonb,
   10),
  ('Comparison',  'eyes', false, NULL, NULL, '[]'::jsonb, 11),
  ('Worldliness', 'eyes', false, NULL, NULL, '[]'::jsonb, 12),
  ('Fear', 'ears', true,
   '“What you heard is what will happen.”',
   'Fear comes by hearing too. Before you count what you’re afraid of, count what you listened to today — and turn one of those voices off tomorrow.',
   '[{"ref":"2 Timothy 1:7","text":"For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind."},
     {"ref":"Psalm 56:3","text":"What time I am afraid, I will trust in thee."},
     {"ref":"Isaiah 41:10","text":"Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness."}]'::jsonb,
   20),
  ('Anxiety',   'ears', false, NULL, NULL, '[]'::jsonb, 21),
  ('Confusion', 'ears', false, NULL, NULL, '[]'::jsonb, 22),
  ('The tongue', 'mouth', true,
   '“If you don’t say it now, you lose.”',
   'Before you answer anyone who has pushed you, take one full breath and ask: does this need saying, and does it need saying by me, now? If the answer is no, the silence is the victory.',
   '[{"ref":"Psalm 141:3","text":"Set a watch, O LORD, before my mouth; keep the door of my lips."},
     {"ref":"Proverbs 15:1","text":"A soft answer turneth away wrath: but grievous words stir up anger."},
     {"ref":"James 3:2","text":"For in many things we offend all. If any man offend not in word, the same is a perfect man, and able also to bridle the whole body."}]'::jsonb,
   30),
  ('Anger', 'mouth', true,
   '“You have a right to be angry, so you have a right to act on it.”',
   'Don’t let the sun go down on it. Anything still hot when you keep the watch gets named tonight, not carried to bed.',
   '[{"ref":"Ephesians 4:26","text":"Be ye angry, and sin not: let not the sun go down upon your wrath:"},
     {"ref":"Proverbs 16:32","text":"He that is slow to anger is better than the mighty; and he that ruleth his spirit than he that taketh a city."},
     {"ref":"James 1:19","text":"Wherefore, my beloved brethren, let every man be swift to hear, slow to speak, slow to wrath:"}]'::jsonb,
   31),
  ('Complaining', 'mouth', false, NULL, NULL, '[]'::jsonb, 32),
  ('Discouragement', 'mind', true,
   '“Nothing is changing. Look at the record.”',
   'Look at the record — really look. Open the wall and count the stones you laid on the nights you were sure nothing was changing.',
   '[{"ref":"Galatians 6:9","text":"And let us not be weary in well doing: for in due season we shall reap, if we faint not."},
     {"ref":"Psalm 42:11","text":"Why art thou cast down, O my soul? and why art thou disquieted within me? hope thou in God: for I shall yet praise him, who is the health of my countenance, and my God."},
     {"ref":"Isaiah 40:31","text":"But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint."}]'::jsonb,
   40),
  ('Offense', 'mind', true,
   '“Rehearse it. Get it right for when you see them.”',
   'Rehearsing is how offense moves in. The moment you catch yourself replaying it, say the verse out loud and put it down.',
   '[{"ref":"Proverbs 19:11","text":"The discretion of a man deferreth his anger; and it is his glory to pass over a transgression."},
     {"ref":"Ephesians 4:32","text":"And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ’s sake hath forgiven you."}]'::jsonb,
   41),
  ('Shame',      'mind',    false, NULL, NULL, '[]'::jsonb, 42),
  ('Pride',      'mind',    false, NULL, NULL, '[]'::jsonb, 43),
  ('Temptation', 'company', false, NULL, NULL, '[]'::jsonb, 50),
  ('Idleness',   'company', false, NULL, NULL, '[]'::jsonb, 51),
  ('Compromise', 'company', false, NULL, NULL, '[]'::jsonb, 52)
ON CONFLICT (enemy) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- 3) Sword-drill progress: how many times the user has said a verse from memory.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.victory_drill_progress (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  enemy         text NOT NULL,
  verse_ref     text NOT NULL,
  times_said    integer NOT NULL DEFAULT 0 CHECK (times_said >= 0),
  last_said_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT victory_drill_progress_user_enemy_verse_key UNIQUE (user_id, enemy, verse_ref)
);
CREATE INDEX IF NOT EXISTS victory_drill_progress_user_date_idx
  ON public.victory_drill_progress (user_id, last_said_at DESC);

ALTER TABLE public.victory_drill_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own drill progress" ON public.victory_drill_progress;
CREATE POLICY "Users can view their own drill progress"
  ON public.victory_drill_progress FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own drill progress" ON public.victory_drill_progress;
CREATE POLICY "Users can insert their own drill progress"
  ON public.victory_drill_progress FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own drill progress" ON public.victory_drill_progress;
CREATE POLICY "Users can update their own drill progress"
  ON public.victory_drill_progress FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own drill progress" ON public.victory_drill_progress;
CREATE POLICY "Users can delete their own drill progress"
  ON public.victory_drill_progress FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS update_victory_drill_progress_updated_at ON public.victory_drill_progress;
CREATE TRIGGER update_victory_drill_progress_updated_at
  BEFORE UPDATE ON public.victory_drill_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─────────────────────────────────────────────────────────────
-- 4) A fast set against a gate. The active fast is the latest row with ended_on IS NULL.
--    days: three-letter weekday names, e.g. {Mon,Thu}.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.victory_fasts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind        text NOT NULL,
  days        text[] NOT NULL DEFAULT '{}'::text[],
  gate        text CHECK (gate IS NULL OR gate IN ('eyes','ears','mouth','mind','company')),
  started_on  date NOT NULL DEFAULT current_date,
  ended_on    date,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS victory_fasts_user_date_idx
  ON public.victory_fasts (user_id, started_on DESC);

ALTER TABLE public.victory_fasts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own fasts" ON public.victory_fasts;
CREATE POLICY "Users can view their own fasts"
  ON public.victory_fasts FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own fasts" ON public.victory_fasts;
CREATE POLICY "Users can insert their own fasts"
  ON public.victory_fasts FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own fasts" ON public.victory_fasts;
CREATE POLICY "Users can update their own fasts"
  ON public.victory_fasts FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own fasts" ON public.victory_fasts;
CREATE POLICY "Users can delete their own fasts"
  ON public.victory_fasts FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS update_victory_fasts_updated_at ON public.victory_fasts;
CREATE TRIGGER update_victory_fasts_updated_at
  BEFORE UPDATE ON public.victory_fasts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─────────────────────────────────────────────────────────────
-- 5) The monthly assembly: one row per user per month (the first of the month).
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.victory_assemblies (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month         date NOT NULL CHECK (EXTRACT(DAY FROM month) = 1),
  serving       text,
  fruit         text,
  to_god        text,
  to_authority  text,
  to_body       text,
  closed_at     timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT victory_assemblies_user_month_key UNIQUE (user_id, month)
);
CREATE INDEX IF NOT EXISTS victory_assemblies_user_month_desc_idx
  ON public.victory_assemblies (user_id, month DESC);

ALTER TABLE public.victory_assemblies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own assemblies" ON public.victory_assemblies;
CREATE POLICY "Users can view their own assemblies"
  ON public.victory_assemblies FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own assemblies" ON public.victory_assemblies;
CREATE POLICY "Users can insert their own assemblies"
  ON public.victory_assemblies FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own assemblies" ON public.victory_assemblies;
CREATE POLICY "Users can update their own assemblies"
  ON public.victory_assemblies FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own assemblies" ON public.victory_assemblies;
CREATE POLICY "Users can delete their own assemblies"
  ON public.victory_assemblies FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS update_victory_assemblies_updated_at ON public.victory_assemblies;
CREATE TRIGGER update_victory_assemblies_updated_at
  BEFORE UPDATE ON public.victory_assemblies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
