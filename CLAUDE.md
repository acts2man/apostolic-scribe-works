# CLAUDE.md — MinistryOS

## Project Identity

**MinistryOS** is a ministry operating system for Apostolic/Oneness Pentecostal
preachers and Bible students. It is deployed on **Lovable** with **Supabase** as the
backend (Postgres, Auth, Storage, Edge Functions).

**Naming (current as of 2026-12-10).** The product is **MinistryOS**. It was
previously called *KingdomOS* and *Apostolic Scribe Works*; both are retired and
should not appear in anything user-facing. Two places still carry the old name for
mechanical reasons, and that is fine — do not "fix" them without being asked:

- the git repository and working directory are still `apostolic-scribe-works`
- older migrations, commits and docs reference the previous names as history

**Spelling (owner, 2026-12-17): "MinistryOS" is ONE word, everywhere** — copy, logo, titles, meta tags,
emails, prompts, Stripe product names, captions and docs. Never "Ministry OS". The wordmark is
`Ministry<b>OS</b>` with no space between the parts. Machine identifiers (`ministry-os` in Stripe
metadata, the User-Agent, deploy targets) are not the name and stay as they are.

The owner's own Supabase project for this app is named `MinistryOS`
(ref `bxsoxypoztuahqffutge`), and the deploy targets are `getministryos` /
`ministry-os`.

The owner (Troy Johnson) is not a developer. All technical work — prompts, architecture, debugging — is driven through Claude. Troy communicates directly, expects honest root-cause diagnosis before solutions are proposed, and will push back firmly if something doesn't work or if a response feels like guessing.

---

## Tech Stack

- **Frontend**: Vite 5 + React 18 + TypeScript + Tailwind CSS + shadcn/ui + Framer Motion + TipTap (rich text editor)
- **Backend**: Supabase (Postgres with pgvector, Auth, Storage, Edge Functions in Deno/TypeScript)
- **AI — Primary**: Anthropic Claude API (direct fetch, no SDK)
  - `claude-sonnet-4-6` (generation, reasoning, voice realization)
  - `claude-haiku-4-5-20251001` (lightweight tasks: evaluation, verification, stress tests)
- **AI — Secondary**: OpenAI (embeddings via `text-embedding-3-small` at **768 dimensions**, Whisper transcription, TTS with "onyx" voice)
  - NOT `ada-002`/1536. This file said ada-002 for a long time; the functions pass
    `dimensions: 768` and all three embedding columns are `vector(768)`. Using the
    wrong model or dimension makes every similarity search silently useless.
- **Billing**: Stripe (checkout, customer portal, subscription tracking)
- **Codebase**: ~39,700 lines across 46 pages, 32 hooks, 36 edge functions

---

## Three Pillars

### 1. STUDY — Bible Reader + Study Engine
- **Bible Reader** (`/bible`): Chat-driven study surface. Verse data from external `bible-api.com` (KJV/ASV). Strong's interlinear from `kjv_strongs` table (31,102 rows, full KJV). StudyChatPanel on right side. Quick-action chips: Cross-References, Greek-Hebrew, Commentary, Context, Smart Insights.
- **Study Engine** (`/study-engine`): 10 modes (Verse, Word, Passage, Context, Chain, Theme, Character, plus Follow a word, Type & shadow and Guided study since 2026-12-14 — see "Study Engine grounding" below) × 5 output styles (Simple, Deep, Teaching, Preaching, Devotional). 9-step pipeline in `study-engine` edge function (2,178 lines). Companion functions: `study-chat`, `topical-chains`, `word-chain`, `interpretive-perspectives`, `translation-compare`, `doctrinal-insight`, `doctrine-timeline`.

### 2. PREACH — Sermon/Message Builder
- **Message Builder** (`/message-builder`): 3 input modes (Natural, Structured, Voice Coach). Currently simplified to `simple-generate` edge function (single Claude call) replacing a 14-layer pipeline that timed out. Troy's own Knowledge Base entries (25 of the table's 171 rows) are the voice/style training corpus. Output sections: scripture, context, tension, revelation, application, prophetic build, altar call, apostolic insight.
- **Manuscript Workspace** (`/manuscript`): Full-screen TipTap rich editor for finished sermons.
- **Voice Profile** (`/voice-profile`): VoiceStudio for recording/upload + coaching. Pipeline: `transcribe-audio` (Whisper) → `analyze-voice` (Claude) → `voice_profiles` + `preaching_mind` JSONB. Supporting functions: `voice-coach`, `voice-feedback`, `voice-evaluate`, `voice-gap-engine`.

### 3. WALK — Walk in Victory (redesigned 2026-12-18, owner-approved)
- Screens: Today (`/victory`), My Wall (`/victory/wall`, each gate at `/victory/wall/:gate`), Progress
  (`/victory/progress`), with Michael over every page; More holds Getting started, What Michael knows
  (`/victory/foundation`) and Field manuals (`/victory/armory`). See "Walk in Victory — the daily walk" below.
- PIN-locked separately from app auth (`profiles.victory_pin_hash`)
- Companion chat ("Michael") via `victory-teach` edge function
- OpenAI TTS with "onyx" voice (waveform-first, text-fade-in flow)
- Profile learning via `victory-profile-builder`

---

## Non-Negotiable: Doctrinal Guardrails

**Every AI-facing edge function MUST enforce Oneness/Apostolic Pentecostal theology.**

- Explicitly prohibit Trinitarian language ("God the Son", "God the Holy Spirit", "three persons", "second person of the Trinity", etc.)
- Jesus IS God manifested in flesh — not a separate person from the Father
- The Godhead is ONE God revealed in Father, Son, and Holy Ghost — not three persons
- KJV is the primary Bible translation for all generated content
- The Doctrinal Integrity Filter scans every AI output before it reaches the user
- This is a foundational platform requirement, not a feature toggle

---

## Database (37 Supabase Tables)

### Populated & Working
| Table | Rows | Purpose |
|-------|------|---------|
| `kjv_strongs` | 31,102 | Full KJV with Strong's tags, all 66 books |
| `correction_memory` | 83 | Active learning corpus for generation improvement |
| `benchmark_library` | 35 | Gold-standard examples for evaluation |
| `knowledge_base_entries` | **20** (2026-12-17) | Voice-training corpus. Was 171 (25 Troy's, 146 Pastor Zotzman's) on 2026-12-10; on 2026-12-17 it held 10 each, Pastor Zotzman's all re-uploaded that night. Who removed the rest was not established; the 171 are still in Lovable Cloud and the daily backups. |
| `ai_jobs` / `ai_job_sections` | 25+ | Async job system for background generation |
| `ai_usage_events` | 0 | Cost tracking table + `_shared/usage.ts` are wired, but NO row has ever been recorded. Every cost figure on the admin dashboard is an estimate until one generation runs. |
| `sermons` / `sermon_results` | **96** / 129 | Generated sermons and parsed sections. 35 of the 96 sermons are Troy's, 61 the second user's. |

### Reference Data — BACKFILLED (verified 2026-12-10, live query)
| Table | Rows | Status |
|-------|------|--------|
| `verses` | 31,105 | Populated. Earlier docs claimed 3 rows — that is stale. |
| `lexicon` | 14,197 | Populated. Earlier docs claimed 12 rows — stale. |
| `cross_references` | 589,029 | Populated. Earlier docs claimed 4 rows — stale. |
| `kjv_strongs` | 31,102 | Populated, all 66 books. |

Do not repeat the "critical data gaps" claim without re-querying. It was true once
and was carried forward in this file long after the backfill.

### Key DB Functions (SECURITY DEFINER)
- `match_knowledge_base` — pgvector cosine similarity for sermon KB
- `match_victory_checkins` — pgvector similarity for Victory check-ins
- `match_victory_knowledge_base` — pgvector similarity for Victory KB
- `handle_new_user` / `handle_new_user_subscription` — auth triggers

### Realtime (easy to lose in a migration)

Realtime is enabled on `ai_jobs`, `ai_job_sections`, `study_results` and
`sermon_results`. If these publications are not re-enabled after any backend move,
generation still works but **progress stops appearing in the UI** — jobs look stuck.

### Infrastructure facts (verified 2026-12-10)

- Whole database: **239 MB**. Extensions: `vector` 0.8.0, `pgcrypto`, `uuid-ossp`,
  `pg_stat_statements`, `supabase_vault`, `plpgsql`. No `pg_cron`, no `pg_net`.
- 207 RLS policies total: 200 on public across 58 tables, 7 on storage.
- Storage buckets: `avatars` (public, 2 files) and `sermon-audio` (private, 2 files).
- 2 auth users, email identities only. 2 triggers on `auth.users`
  (`on_auth_user_created`, `on_auth_user_created_subscription`) plus 31 `updated_at`
  triggers.
- All 7 public functions grant EXECUTE to PUBLIC, anon, authenticated and
  service_role. Six are SECURITY DEFINER (`update_updated_at_column` is not).
- **No edge function uses `LOVABLE_API_KEY`** and none call a Lovable AI gateway —
  Anthropic and OpenAI are called directly. The app has no runtime dependency on
  Lovable's AI, so leaving Lovable Cloud does not break generation.

### RLS Pattern
All app tables: `auth.uid() = user_id`. Reference tables (`verses`, `lexicon`, `cross_references`, `kjv_strongs`, `interlinear_cache`): public-readable.

---

## Edge Functions — Key Files

| Function | Lines | Purpose |
|----------|-------|---------|
| `generate-sermon` | 3,446 | Full 14-layer sermon pipeline (currently bypassed by `simple-generate`) |
| `orchestrator` | 2,877 | Single entry point for all generation flows (sermon, study, victory, etc.) |
| `study-engine` | 2,178 | 9-step study pipeline |
| `job-dispatcher` / `job-worker` | 840 | Async job system for chunked generation |
| `simple-generate` | ~200 | Lightweight single-call sermon generation (current active path) |
| `study-chat` | — | Verse-aware Q&A for Bible Reader and Study Engine |
| `victory-teach` | — | Scripture-grounded teaching for Victory companion |
| `victory-assist` | — | Conversational companion chat |
| `analyze-voice` | — | Builds voice profiles from uploaded content |
| `voice-coach` | — | Interactive voice coaching sessions |
| `transcribe-audio` | — | OpenAI Whisper transcription |
| `generate-embedding` | — | OpenAI embeddings for all RAG features |
| `tts` | — | OpenAI TTS with "onyx" voice |

### AI Call Pattern (Claude)
All Claude calls use direct `fetch` — no SDK:
```typescript
const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

async function callAI(apiKey, system, user, model, maxRetries, maxTokens) {
  // Direct fetch to Anthropic endpoint
  // System prompt is top-level (not in messages array)
  // JSON responses: strip ```json fences before parsing
}
```

### Environment Secrets
- `ANTHROPIC_API_KEY` — Primary AI generation
- `OPENAI_API_KEY` — Embeddings + Whisper + TTS only
- Stripe keys for billing

---

## Frontend Architecture

### Routing (`src/App.tsx`)
- Public: `/`, `/features`, `/how-it-works`, `/for-ministers`, `/for-believers`, `/victory-assistant`, `/pricing`, `/about`, `/contact`, `/auth`, `/reset-password`, `/onboarding`
  - `/pricing` was restored on 2026-12-13. Commit `e4c9a73` had dropped the route, so the three in-app links to it (UpgradePrompt, GenerationLimitPrompt, Settings → View Plans) were landing on the 404 page.
- App (wrapped in `AppLayout` + `AuthProvider`):
  - `/dashboard`, `/journey`
  - `/bible`, `/study`, `/study-engine`, `/study/getting-started` (Study → Getting started, open to every plan)
  - `/sermons`, `/message-builder`, `/sermon-builder`, `/messages` (all → `SermonBuilder`)
  - `/voice-profile`, `/knowledge`, `/notes`
  - `/victory`, `/victory/wall`, `/victory/wall/:gate`, `/victory/progress`, `/victory/armory`, `/victory/foundation`, `/victory/getting-started` (all inside `VictoryGate`); `/victory/ride`, `/victory/assembly`, `/victory/walk` redirect to Progress
  - `/manuscript` (standalone, outside layout)
  - `/admin`, `/admin/audit`, `/settings`

### Design System
- Dark navy `#1a2332` + gold `#c9952b`
- Playfair Display headings, Inter body
- Tailwind semantic tokens in `index.css` and `tailwind.config.ts`
- Never frame as "AI" **inside the app** — always "system / assistant that helps you" (the builder's helper is the "Message Assistant").
  The public pages are the one exception, at the owner's request (2026-12-13): they explain plainly what artificial intelligence does here and what it never does.

### The app redesign (being built in, from 2026-12-13)

The owner approved a redesign of the whole app as an HTML preview. It is being built into the
real screens one at a time. What exists so far and how it is done:

- `src/styles/app/mx.css` — **the approved design's stylesheet, ported class for class**: a class
  `foo` in the design is `mx-foo`, a token `--x` is `--mx-x`. A redesigned page puts `mx` on its
  root element (usually `className="mx mx-main"`). Do not hand-edit the ported rules; a page's own
  additions go in `src/styles/app/<page>.css`, imported by the page.
- `src/styles/app/shell.css` + `AppLayout.tsx` / `AppSidebar.tsx` / `MobileBottomNav.tsx` — the frame.
  Tablet and wider: the dark rail and **no top bar** (each page carries its own heading; Back, plan,
  account, settings and sign-out live in the rail). Phone: a 56px light top bar, and the dock is
  Home / Study / Preach / Walk / More, where each pillar raises a menu of its tools. Entering the
  Reader, Study Engine, Message Builder or Victory from a menu still calls `nav.enterSection(…)`,
  so the second-level phone bars and their intents work as before.
- `src/pages/Dashboard.tsx` — the Overview, the worked example of a ported screen.
- Sticky offsets inside a page use `top: var(--mx-top)` (0 on desktop, 56px on phones).
- Manrope is the interface face across the app; Cormorant Garamond for display, EB Garamond for reading.

Rules that were set for this work and still hold: presentation only (hooks, queries, routes,
intents and gates stay as they are); nothing in the design is faked where the app has no data for
it; in-app wording never says "AI".

**Walk in Victory — the daily walk (redesign, 2026-12-18, owner-approved).** Troy and a tester found the Wall
version confusing (about twelve invented names, six tabs plus a More of six, a 6 pm lock, sixteen enemies). The goal,
in the owner's words: escape the corruption that is in the world through lust (2 Peter 1:4) and rule over yourself;
prayer, the Word and fasting are the power, the five gates are where it is used. What was built:
- Four places: Today, My Wall, Michael, Progress (`VicShell`, always dark, `data-time="night"`). The goal sits in a bar
  at the top of every page (`GoalBar`, "Why we do this" opens it) and in full on Today (`GoalCard`); text in `GOAL`.
- Today: prayer / the Word / fasting tiles, each opening a sheet with optional notes (minutes, quality, what they
  brought, impact, what they heard from God; what they read; kind of fast and notes, plus a weekly fast plan), the gate
  to guard, and **Check in**: any time, five gates Held / Slipped / Not tested with optional notes (what came, how hard,
  how they held / what failed, how to be stronger next time) and a day note; can be reopened and changed the same day.
- Data: migration `20261218071353_victory_walk_redesign.sql` adds `gates`, `prayer_detail`, `word_detail`,
  `fast_detail` (jsonb) and `day_note` to `victory_watches`. Readers in `src/lib/victoryDay.ts` (no imports, so
  victoryWall and victoryWalk don't import each other at load). All derivation in `src/lib/victoryWalk.ts`: a held gate
  lays a brick, a slip cracks it, three held days mend it, missed or not-tested days take nothing. Older days with only
  `marks` are read as: anything through = slipped, else held. Weekly recap (`weekRecap`): strong points, weak points,
  next steps (their own "next time" notes first), and a day-by-day journal of their notes. Test: `src/test/victoryWalk.test.ts`.
- Michael: `victory-teach` reads the new columns and describes check-ins, notes and the goal in plain words.
- Screens: `src/pages/victory/VictoryToday|VictoryWall|VictoryGatePage|VictoryProgress.tsx`, components in
  `src/components/victory/daily/`, styles `src/styles/app/walk.css` (`wv-` prefix). Night Ride, Assembly and My Walk are
  no longer routed (files kept); the old WatchOverlay is unused. Getting started text rewritten; its old screenshots dropped.

**Walk in Victory: Back, Leave, verses and the lock (owner, 2026-12-20).**
- Every Back inside Victory goes UP, never out: a gate page to My Wall, any other page to Today (`victoryUp` in
  `src/lib/victoryNav.ts`). On Today the header button, the rail's Back and the dock's Back say **Leave** (door icon) and go
  Home. The rail and `BackPill` get this from `NavigationHistoryContext` (`leavesVictory`). Victory's tabs navigate with
  `replace`, so history stays shallow.
- The phone's/browser's own Back: `VictoryBackGuard` (mounted by `VictoryGate` while unlocked) turns the history entry under
  the first Victory page into a "floor" (`vicFloor`, URL /victory) and marks Victory entries `vicIn`. Landing on the floor
  pushes the page above where they were, or Today plus a "Leave Walk in Victory?" sheet; Back again or Yes goes back past the
  floor (Home if there was nothing before). Its popstate listener is registered once with refs: a listener tied to a render
  is swapped out before the event reaches it, and the router can show the floor before the listener runs, so `lastPath` is
  not overwritten on the floor.
- Close buttons (`.vic-x`, victory.css): white circle, dark X, on every Victory sheet, the check-in and Michael's panel.
- Suggested chapters (Job 31, Mark 4…) open in `VictoryReader`, a sheet reading `verses`, with previous/next chapter and
  "I read …"; never link to `/bible` from inside Victory (it leaves the section and asks for the PIN again).
- The lock (`src/lib/victoryLock.ts`): open state is in memory only (reload / closed app / sign-out = locked). It stays open
  while the member uses the rest of the app or another tab, and locks after 1, 5, 15 or 30 minutes (their pick in More,
  localStorage `mos-victory-lock-min:<uid>`, default 5) without use of Victory, counted from their last use or from leaving it.
  Test: `src/test/victoryNav.test.ts`.

**Walk in Victory — the Wall (built 2026-12-13; superseded 2026-12-18, history).** The preview's Victory is now the
live one:

- Tables (migration `20261213120000_victory_wall.sql`, applied to production): `victory_watches`
  (one row per night: marks per gate, prayer, fast, the sealed line), `victory_field_manuals`
  (16 seeded, 6 written and published; there is no admin editor yet — edit rows directly),
  `victory_drill_progress`, `victory_fasts`, `victory_assemblies`. RLS on all five.
- Every derived number (stones, gate states, repair, the 52-night tower, the Ride's patterns) is
  computed from `victory_watches` by the pure functions in `src/lib/victoryWall.ts`. Rules: a
  missed night lays nothing and takes nothing; a gate that got through cracks, three held nights
  repair it, a new breach resets repair, at most one repair step a night; 3+ missed nights shows
  "Returning". Nothing is ever removed from the wall.
- Screens: `src/pages/victory/*` inside `components/victory/wall/VicShell`; the nightly watch is
  `WatchOverlay`; styles in `src/styles/app/victory.css` (`vic-` prefix). `VictoryDashboard.tsx` is
  no longer routed (file kept).
- Michael: `victory-teach` appends "WHAT THEY RECORD IN WALK IN VICTORY" (`buildWallSummary`): today's
  date on the user's clock (the chat sends `today` = `watchDay()`; the server runs on UTC, already tomorrow on
  a US evening), the wall's gate states, and the last eight days in full — each mark with gate, verdict, when,
  where and the user's own line; prayer, prayer note, in the Spirit; the Word read, what it said and the
  reading answers; fasting; thanks; the sealed line; and a day still in progress (unsealed). Plus the active
  fast. Service-role reads with explicit `.eq("user_id", user.id)`, guarded. Until 2026-12-14 (v4) it carried
  verdicts only, no "today", and nothing unsealed, so Michael could not place "today's watch" when asked.
  Its doctrinal guardrails were not touched; one non-doctrinal rule line tells him he can see this record.

Still not built: the preview's Appearance screen (choosing accent, panels, background and typefaces).

**Study → Getting started (2026-12-16, owner).** `src/pages/StudyGettingStarted.tsx`, first in the Study group of
the rail and the phone's Study menu. It uses `GuidePage`, whose steps may now carry a `video` (shown where screenshots
go, `preload="none"`): the Bible Reader video (`bible-deep`) and the in-app cut of the Study Engine video
(`study-deep-app`, the public video with its one "AI" line reworded, since in-app wording never says it), plus steps
on the study assistant and on keeping what you find. Its text is fixed in the file, not admin-editable.

**Getting started pictures.** Both guides show the approved preview's own snapshots, bundled from
`src/assets/guide/` (`<name>-wide.jpg` / `<name>-phone.jpg`, chosen below 640px) and mapped to steps in
`src/lib/guideFigures.ts`. The earlier pictures were Lovable asset manifests (`/__l5e/assets-v1/…`),
which only Lovable's hosting serves — on Netlify they never loaded. Never reference a `/__l5e/` URL.

**The Bible on a phone** has no brand bar: `AppLayout` leaves out `.mos-mtop` on `/bible` and sets
`--mx-top: 0` there, so the Reader's own bar is the top of the screen.

**Red letters.** The words of Jesus are red in the Reader (plain and word-by-word views), KJV only,
with a "Words of Jesus" setting (on by default). The table `src/data/redLetter.json` is built by
`scripts/build-red-letter.py` from open-bibles' `eng-kjv.osis.xml` — the same file bible-api.com
serves the KJV from. `src/lib/redLetter.ts` colours a verse only when its words match the table
exactly (count + checksum); anything else stays in ordinary ink.

**Greek / Hebrew in the Reader.** `generate-interlinear` (v2, deployed 2026-12-13) reads `kjv_strongs` and
looks up each Strong's number in `lexicon` for the original word and short definition — before that it sent
`original: ""`, so the Reader could show only dotted English words. Compound numbers (`G1012+G5087`) are
split; every part resolves. The lexicon gives the dictionary form (ἀγαπάω), not the inflected form in the
verse. The `words` table holds only two hand-entered verses (Mark 1:15, Romans 1:16), so
`useChapterInterlinear` uses it only when it covers the whole chapter.

**Study assistant history (2026-12-17, owner).** `StudyChatPanel` used to wipe the conversation whenever the verse,
chapter or study changed, so tapping another verse in the Reader erased research in progress. It now keeps the thread
until the member presses Clear (with Undo): localStorage `mos-study-chat:<scope>:<userId>`, scope `reader` (Bible Reader)
or `study` (Study Engine), 200 messages kept, the newest 24 sent with each question. A change of place adds a marker
line ("John 3:5") instead of clearing. Never reintroduce a clear-on-context-change. Test: `src/test/studyChatHistory.test.tsx`.

**Study Engine marks vs Notes (2026-12-17, owner asked).** Selecting text in a study raises ONE bar (the floating
`SelectionNotePopup` pill is off there via `StudyResults selectionPill={false}`; the two used to overlap). The four marks
(Revelation, Doctrine, Application, Conviction; meanings in `MARKS`, `HighlightTools.tsx`) are labels only: they save to
`study_notes` and show in **My highlights** (`StudyNotesPanel`, header button with a count, filter by mark). Until this
date that panel could never be opened (`notesOpen` was never set true), so marks were saved but invisible. "Add to Notes"
is the other path: `AddToNotesModal` → `study_notes_v2` → the Notes page. Every save shows a 6-second message naming
where it went, with View (opens My highlights) or Open (`/notes?open=<id>`, `lib/savedToNotes.ts`; NotesWorkspace opens
the note and drops the parameter).

**Book picker:** a coloured grid of three-letter codes (`BookCategoryColors.ts`: `BOOK_CODE`, `toneOf`).

**Reader tools (2026-12-14).** Search, Compare, Refs, Saved sit left of Greek on the wide bar (names fold
to icons below 1380px) and at the top of the phone's Reader tools menu. A tapped verse raises
`VerseActionBar` (five highlight colours, bookmark, cross-references, note, copy). All looked up, never
generated: `src/services/bibleTools.ts` calls SQL functions from migration `20261214120000_bible_reader_tools.sql`
— `bible_search` (whole-word regex over `verses`), `bible_cross_references` / `bible_cross_reference_counts`,
`bible_concordance` (GIN expression index on `strongs_of(words)`, compounds split), `bible_book_order`.
Highlights and bookmarks are `bible_highlights` / `bible_bookmarks` (owner-only RLS), via `useBibleMarks`.
Compare reuses `useBibleReader`'s compare state. Sheets live in `components/bible/ReaderTools.tsx`.

**KJV text repair (2026-12-14).** `verses.text_kjv` and `kjv_strongs.words` (identical text) had lost every
word after the last Strong's-tagged word in about 3,450 verses — Psalm 23:4 ended "they comfort". Restored in
three migrations (`20261214130000…`, `…140000_…pass2`, `…141000_…final_punctuation`) from open-bibles'
`eng-kjv.osis.xml`; originals of all 3,459 changed verses are in `backup.kjv_text_repair_20261214`. Pass 1 took
endings only where the stored words are an exact prefix and the verse did not already end with a full stop;
pass 2 checked 62 more by eye (Psalm titles merged into verse 1, spelling variants) and removed a stray " fn"
from six epistles; pass 3 added three missing closing marks. That source file is not flawless (it repeats a
clause in 1 Chronicles 11:2, and runs "see it" together as "seeit" in places), so never bulk-copy from it
without the guards. Seven verses still end without punctuation and are correct (the sentence runs on).

**Victory knowledge base (My Foundation), fixed 2026-12-14.** The page says it is "what Michael reads
before he answers you", but `victory-teach` never read `victory_knowledge_base`; entries reached Michael
only if `victory-profile-builder` extracted something. `victory-teach` (v3) now appends a "MY FOUNDATION"
block (25 newest entries, ≤8,000 chars, service-role read with `.eq("user_id", user.id)`). The voice
recorder in `premium-prompt-input.tsx` saved entries with no embedding, no profile build and the invalid
category `personal-context`; it now does all three properly (and embeds sermon-KB recordings too).
`useVictoryKnowledgeBase` filters every read/write by user, no longer downloads the embedding column, and
backfills missing embeddings once per visit. `orchestrator` (v2) filters its `victory_profiles` and
`victory_knowledge_base` reads by user; that deploy also shipped the never-deployed "Kingdom OS" →
"MinistryOS" prompt rename from commit `781dcb2`.

**Your knowledge base: What Michael knows (owner, 2026-12-20).** `/victory/foundation` (`MyFoundation.tsx`, styles
`foundation.css`) has two tabs that no longer overlap. **What Michael knows** is a breakdown of the member in six areas
(who you are, the season, what you're dealing with, where you're strong, what keeps coming up, where you are right now),
built by `src/lib/victoryKnows.ts` only from what `victory-teach` hands Michael (the `victory_profiles` row and the
check-ins), plus one "Tell him something" box (words only, no files). **Knowledge base** (`?tab=base`) holds every
`victory_knowledge_base` entry (files are tagged `file`), to open, edit, upload (several at once) and remove. victory-teach
also passes the profile's older lists (battle areas, pain points, triggers, growth areas…) when they hold anything,
because the page shows them. Test: `src/test/victoryKnows.test.ts`.
**Michael answers the question first (owner, 2026-12-20).** Troy asked Michael a direct question and got "nothing was
recorded today… I can only see what's saved in your check-ins". The wall block called itself "you can see all of this" with
strong "answer from it" rules, and the section line said "speak into where they are", so the model made the record the
topic. Both prompts (chat and teaching) now open with "ANSWER THE QUESTION THEY ASKED": answer first, talk about anything
from the Word and pastoral wisdom, use profile / knowledge base / check-ins only when they bear on the question, never make
check-ins the topic or say he can only talk about what is recorded. Do not strengthen the record's wording again.

**Study Engine grounding (2026-12-14).** Production showed the study path never read the reference
tables: the Cross References and Topical Chains tabs had the model write KJV text from memory, and the
page showed nothing until all five tabs finished (~78 s). Now:

- `_shared/scripture-grounding.ts` — `groundStudy(db, input, mode)` builds a "VERIFIED SCRIPTURE DATA"
  block (≤14,000 chars) from the database: the KJV text of a reference, the original words (Strong's +
  lexicon + KJV renderings), the most-linked cross-references, a concordance for word modes (via the new
  SQL function `bible_word_strongs`, migration `20261214150000_bible_word_strongs.sql`), or `bible_search`
  hits for themes and characters. Any failure returns "" and the study runs as before. `job-worker`
  prefixes it to the prior-analysis prompt and every tab (20 s cap), and runs `correctQuotedVerses` on the
  `cross_references` and `topical_chains` HTML, replacing each quoted verse (ranges ≤6 verses) with the
  stored KJV. System prompts and doctrinal guardrails are unchanged. It adds input tokens to every study.
- Second doctrine check (2026-12-26, owner): `job-worker` runs `checkDoctrine` (`_shared/doctrine-check.ts`) on the prior
  analysis and all five tabs before each is saved, then `correctQuotedVerses`. It is the sermon check: `generate-direct`
  reads the same `VERIFY_SYSTEM`. Quoted scripture is never altered; a warning against an error stays a warning. Anything
  new that writes teaching (not a sermon) calls `checkDoctrine` too. Test: `src/test/doctrineCheck.test.ts`.
- New modes: `word_journey` ("Follow a word", up to 110 concordance lines) and `type_shadow` ("Type &
  shadow") go through the job like the others. `guided` ("Guided study") does not start a job:
  `GuidedStudy.tsx` shows the passage and eight Observe / Interpret / Apply questions, and each answer is
  checked by `study-engine` action `guide` (grounded, `DOCTRINAL_ENGINE` + the integrity gate). Saved to
  `study_entries` with `study_mode: "guided"`, `results.guided`.
- Progressive results: sections show as each finishes; a "Still writing: …" strip names the rest.
- Tappable references: `useScriptureLinks` (`ScriptureLinks.tsx`) wraps references inside the HTML-set
  study containers only (`.mos-study-prose`, `.mos-study-html`) — never React-rendered nodes. A tap opens
  `ScripturePreview` (KJV from `verses`); "Open in Reader" saves the study to `study_engine_return` and
  goes to `/bible?ref=…`, which `BibleReader` opens, selects, then removes from the address.
  `src/lib/scriptureRef.ts` re-exports the parser from the shared file, so client and server read
  references the same way.
- Not built (owner's choice): changes to the smart box; Gospel parallels and book overviews were
  discussed only.
- Layout (owner, 2026-12-15): the app's rail folds on opening the Study Engine and on any press inside it
  (#118), and comes back as it was on leaving; from 1280px the study sidebar stays beside results; the
  assistant slides in with results; **New study** closes the assistant (it used to stay open on the plain
  screen and on Guided study — `handleNewStudy` reset `autoCollapsedRef`, so the results effect's own close
  never ran). The "expand main sidebar" arrow shows only while the study sidebar is folded too (it sat on
  that sidebar's edge; the rail's own toggle does the job otherwise).
- Who it is for: the Study Engine is in the Believer plan (`data/plans.ts`); the Message Builder is Minister.

**Study Builder (2026-12-26, owner-approved).** `/study-builder` "Create your own Bible study" (Believer and Minister, area `study`).
- Flow: setup page (`StudyBuilder.tsx`) → `study-builder` edge function writes the outline (`study_outline`, 20 credits) → the member
  approves it (`StudyBuilderStudy.tsx`) → one `study_lesson` job per week (25 credits each, so a failed week refunds itself).
- Tables `bible_studies` and `bible_study_lessons` (`content` = the lesson, `previous` = the version before a rewrite). Dispatch claims
  a week atomically (`planned/ready/failed` → `writing`); the trigger `release_failed_study_lesson` frees it when its job fails.
- One lesson makes both papers. A word marked `[[like this]]` is the answer in the teacher's guide and the blank in the handout; the
  papers must never be stored apart. Pure rules shared by app and server: `_shared/study-lesson.ts` (app: `lib/studyLesson.ts`).
- Server order (`_shared/study-writer.ts`): write → `proofread` (story facts against the passage; a fix must keep every word about God
  and salvation, and a failed reading keeps the lesson) → `enforceDoctrine` (`_shared/doctrine-gate.ts`; unlike `checkDoctrine` it REFUSES
  work it cannot clear, and the credits go back) → `settleScripture` (every quoted verse is the stored KJV; a reference that does not
  exist is dropped). Output carries no denominational label.
- PDFs are drawn in the browser by `lib/studyPaper.ts` (jsPDF, fonts in `src/assets/fonts`), handouts never over two pages, with
  "Made with MinistryOS" at the foot (owner). Word download is planned for a second release.
- Sample studies (owner, 2026-12-27): `src/data/sampleStudies/` (static, no database or credits), page `/study-builder/sample/:slug`,
  read-only, free PDF, "Make one like this" fills the setup. They were proofread by hand against the KJV; proofread any new one too.

**Tutorial videos (2026-12-14).** `scripts/tutorials/` makes narrated walkthrough videos of the app (not part of
the live app). Steps are scripted per tutorial (`guided.cjs` = Study Engine · Guided Study); `voice.cjs` makes the
narration with Cartesia's voice "Parker" (`30894953-bcce-41fe-892c-15ce19c843ff`, model `sonic-latest`; the key is a
network secret on the cloud environment, never in code); `record.cjs` drives the stand-in app (sample data, owner's
choice) at 1920×1080; `build.cjs` adds title/end cards, captions and a ducked lo-fi music bed from
`music/library.json`. The owner's music choice: mildly upbeat lo-fi with a beat, a different track per tutorial,
kept low (bed −37 LUFS, ducked under the voice). See `scripts/tutorials/README.md`.
On the public site (web copies in `public/video/`, re-encoded CRF 23 + faststart, poster = the title card, captions
as .vtt, shown with `HeroVideo` from `kit.tsx`, `preload="none"`): How Preach works in the For Ministers hero; the
Bible Reader, Study Engine, Message Builder, Knowledge Base, Pulpit Mode and Walk in Victory videos in place of the
mock-ups in those six sections of How it works (`Tool` takes `note={false}` there); Walk in Victory also beside the
opening words of the Victory page, Proverbs 25:28 moved left. "For every believer" (Reader, Study Engine, the study assistant in both,
Walk in Victory) sits in the For Believers hero. Pulpit Mode's video runs the real voice-follow engine:
Chromium gets a fake microphone (`launch` in the tutorial) and the stand-in answers `transcribe-audio` with the
manuscript's own words.

**The flagship film (built 2026-12-17).** "What is MinistryOS" (7:14, Parker, Remotion motion graphics + the
stand-in app) sits on the home page in "What is MinistryOS", between the "Every generation reached for a
tool to open the Word." heading and its text (owner: fit it in the existing area, never a full-width block; on phones it keeps the page padding; square corners) (`HeroVideo` with `autoplay`, files `public/video/what-is-ministryos.*`). `autoplay` (owner, 2026-12-17, "like
Wistia"): silent (captions off unless the viewer turns them on; owner) while a third of it is on screen, paused off screen; a pulsing speaker badge top right says "click for sound";
a click anywhere restarts it from 0:00 with sound; reduced-motion and data-saver visitors get the poster. The section is one centred
column (owner, 2026-12-17): heading on one line, film 800px, the old-tools list removed.
**Every public video uses one Wistia-style player** (`VideoPlayer.tsx`, owner, 2026-12-17): a slightly transparent gold
rounded-rectangle play button in the middle, a gold control bar hidden while playing until hover/touch, captions off by default. How it is made and changed: `scripts/film/HANDOFF.md`;
read that first. No Lovable tools or Lovable Cloud (owner, 2026-12-17).
 The player bar (owner, 2026-12-17): shown while paused; while playing it shows for 5 s after play, a move or a tap, then
hides, even with the pointer resting on the film (hover alone and a clicked button's focus used to keep it up the whole time).

**Walk in Victory video (2026-12-20, owner's brief).** "Walk in Victory: how to use it" (8:44, Parker, `scripts/tutorials/victory-walk.cjs`,
recorded from the demo build so prayer, a fast and a check-in are done on camera; files `public/video/walk-in-victory.*`). It is the
tutorial video of the in-app Walk in Victory → Getting started (first section, in place of its picture; that page's heading and numbers
now match the daily walk) and replaced the Wall-era `victory-deep` on the Victory page and How it works. No "AI" in it. Music: a
drums-and-bass bed per section, steady, no ducking (`build.cjs` with `SECTIONS` + `beds`).
The public Victory page (`VictoryAssistantPage.tsx`, rewritten 2026-12-21, owner) now describes the daily walk: the goal, why the
flesh, the four daily things (strength, check-in, My Wall, Michael) plus Progress, the five gates, privacy and a first week. Its
pictures are frames of that recording (`src/assets/site/victory-{today,checkin,wall,michael,progress}.jpg`, captioned as example content).
**Name (owner, 2026-12-21): the public pages call it "Walk in Victory" everywhere** (menu, footer, home, How it works, For
Believers), never "Victory Assistant". The address stays `/victory-assistant`. App screens are shown with `Shot` (`kit.tsx`).
"For every believer" (For Believers hero) had its Wall-era Walk in Victory part replaced (2026-12-21): `believer-victory.cjs`
recorded from the demo build, spliced in by `splice-believer.cjs`, built as `believer-deep2`, published as `believer-deep.*`.
**The research step (owner, 2026-12-21).** "How Preach works" (For Ministers hero, `how-preach.*`, 5:37) now has a research
section after the burden: word studies, chains, history and illustrations take days by hand; "all the research a normal sermon
prep needs is built into the engine… it does the research for you" (the owner's framing: the model was trained on that
research; no caveats on the public video, never "it searches the internet"); the Bible Reader shows the Greek behind "abide";
research directions are typed into the burden; the manuscript shows them woven in. The in-app cut (`how-preach-app.*`, Message
Builder → Getting started, first section) says no "AI" and adds "check every story and every fact before you preach it". Fact
the copy must respect: `generate-direct` looks nothing up (no Strong's, no web); the Reader and Study Engine do.

**The phone top bar on desktop (fixed 2026-12-15).** Since #117 made `AppLayout` a lazy chunk, `shell.css` loads after
Tailwind, so `.mos-mtop { display: flex }` beat the header's `md:hidden` and the 56px phone bar showed above every
signed-in screen on tablet and desktop. `shell.css` now hides it from 768px itself. Any other lazily loaded stylesheet
that sets `display` on an element which also relies on a Tailwind responsive class has the same trap.

**Which writer the Message Builder uses (owner's decision, 2026-12-15).** `job-worker` (v4) sends every account to
`generate-direct` unless `voice_profiles.use_direct_generation` is explicitly false; the column defaults to true and
every row is true (migration `20261215180000_direct_generation_default.sql`). Before this only the owner's account
was on it; everyone else got the Pass 1/2/3 pipeline, which used the 8 longest of the 20 newest uploads and never
read the ten chosen messages, the standing rules (`voice_preferences`) or the voice-reference depth, although the
Knowledge Base says the builder reads all three. `generate-direct` with no uploads returns success:false and the job
falls back to the pipeline. It does not read the voice report (`voice_profiles`), so public copy must not call the
report what messages are built from. The builder's "Remember this going forward" (`PromotePanel`) is only in the
unrouted `SermonOutput`/`LiveVoiceCoach`, so do not claim it either; standing rules are typed in the Knowledge Base.

**My bold & highlight (owner, 2026-12-27).** A switch at the top of the Message Builder's manuscript (and per section in its
three-dot menu) puts the preacher's OWN bold, yellow highlight and italics on the whole message. Shown only where
`voice_profiles.emphasis_style` is filled (`{examples}`: his manuscripts as he marked them, set by SQL, never in the repo; Troy only so
far). `apply-emphasis` (`withCredits` `sermon_style`, 0 credits, about 9 cents of Sonnet a message) returns only marks on numbered
lines, never text; `src/lib/emphasis.ts` wraps words already on the page, compares the text before and after, and caps the
highlight at about 4.5% of the words. `DraftSection.emphasis.before` is the HTML without the marks, so the switch comes off cleanly;
anything that replaces a section's words uses `withNewContent` (DraftCanvas) so unchanged lines keep their marks. "Copy to
clipboard" carries the formatting to Word. Highlights are yellow everywhere. Test: `src/test/emphasis.test.ts`.

**Share menu (owner, 2026-12-30).** `ShareMenu` sits beside focus mode and dictation in the Preach editor and in the Message Builder's
bar (the phone's More sheet lists the same items): Download PDF, Download Word, Print, Copy text, and "Send the PDF" where the device can
share files. It takes the page as it is at that moment, saved or not. One reader, `lib/manuscriptDoc.ts`, turns the editor's HTML into
blocks and runs; `manuscriptPdf.ts` (jsPDF, `src/assets/fonts`) and `manuscriptWord.ts` (hand-written OOXML, jszip) both draw from it, so
a new mark or block goes in the reader and in both writers. Hebrew is reversed by `rightToLeft` because jsPDF does not. Study Builder's print
window has Download Word too (`studyWord.ts`). Save to Google Drive is the next release. Test: `src/test/shareManuscript.test.ts`.

**Credits ×10 and yearly plans (owner, 2026-12-19).** Every credit number was multiplied by 10 at once (migration
`20261219040000_credits_x10_yearly.sql`, guarded by `credit_settings.credit_scale = 10` so it never runs twice): one credit
now covers up to **$0.005** of AI cost (was $0.05). Believer 1,500 / Minister 3,500 a month, Walk in Victory +500, trial 750,
own-key 250, packs 500 / 1,500 / 5,000 (same $9 / $24 / $69; new Stripe prices `mos_pack_v2_*`, the old ones archived and
×10'd by the webhook if ever bought), study 60, chat 10, sermon 40–160 (`SERMON_CREDITS`; the `sermon` price row stays 1
per unit), referral rewards 30 credits per $1 (`referral-math.ts` /100) and gift 500. Balances, ledger rows and referral
commissions were scaled too. Dollar prices and margins did not change. **Any new credit number must be in these units**,
and anything that turns credits into dollars uses `CREDIT_USD` (`data/plans.ts`) / `* 0.005` in SQL.
Yearly billing = two months free: Believer $149, Minister $349, Victory $50 (`yearly` in `data/plans.ts`; Stripe secrets
`STRIPE_PRICE_<PLAN>_YEARLY`, `STRIPE_PRICE_VICTORY_YEARLY`, made by `stripe-setup` on the monthly products). Credits still
come **monthly**: `grant_plan_credits(..., p_anchor)` gives one month (`plan_period_end`) and records the paid year in
`credit_balances.plan_paid_through` / `plan_cycle_anchor`; `refresh_plan_credits()` (called by `spend_credits` and
`credit_summary`) refills the allowance when the next month starts. `subscriptions.billing_interval` is month | year.
Monthly → yearly goes through `manage-plan` (prorated, billed now); yearly → monthly is refused (`yearly_to_monthly`):
payments are final, so the year runs and the member cancels renewal. Checkout and Terms say yearly payments are not refundable.

**Plans and billing (2026-12-16).** Each plan is its own space: `useAccess` decides menus, guards and the
Overview (its name: reading room / study / ministry desk, plus one "next step" card). Buying and changing:
- New plan or credit pack: `create-checkout` (Stripe Checkout; one subscription per member, 409 if one is active).
- Every later change: `manage-plan` (`ready`, `status`, `preview`, `change`, `cancel`, `resume`) on the existing
  subscription. Moving up bills the prorated difference now (`always_invoice` + `pending_if_incomplete`) and tops up
  credits at once; moving down credits the next bill. Screen: My account → **Plan and billing** (`/account?tab=plan`, `components/account/PlanSection.tsx`,
  `usePlanBilling.ts`). Until 2026-12-20 it was its own page, `/account/plan`; that address now only redirects there
  (query kept), because Stripe Checkout, the billing portal and old links still return to it. Link to `?tab=plan`.
  The foot of every My account tab (`AccountPromo`) shows the plans above the member's (Free: Believer and Minister;
  Believer: Minister), Walk in Victory if not added, and "Need more credits?" with `PACKS`; never for owner/exempt.
- `_shared/stripe-sync.ts` holds the sync used by both `stripe-webhook` and `manage-plan` (grants idempotent per invoice).
- Until `STRIPE_SECRET_KEY` and both plan prices are set, all of them answer 503 `payments_not_ready` and the app
  shows "coming soon". Run `stripe-setup` once the key is set (prices, webhook, billing-portal configuration).
- **Checkout first, account after (owner, 2026-12-16).** Signed out, a paid plan button goes to `/checkout/:plan`
  (`Checkout.tsx`, copy in `data/planDetails.ts`): name + email → `start-checkout` (public; 409 if the email has an
  account) → Stripe → `/checkout/complete?session_id=` (`CheckoutComplete.tsx`) → `finish-signup` (`lookup`, then
  `create`: makes the confirmed account, attaches the subscription, grants credits) → sign in → `/onboarding`.
  Signed in, the same page calls `create-checkout`. Every subscription checkout takes a card
  (`payment_method_collection: always`; trial ends with no card → cancel) via `trialCheckoutSettings`. A paid
  subscription nobody claimed is attached on `manage-plan` status to a confirmed account with the same email.
- Every paid plan card (public pages and Plan and billing) has its own Walk in Victory switch, on by default; a choice
  made signed out is kept in localStorage (`lib/planChoice.ts`) and offered again after sign-up.

**Phone reading space, text size, slow pages (owner, 2026-12-20).** On a phone the brand bar (`.mos-mtop`) is drawn
only outside the sections: `SECTION_PATHS` in `AppLayout.tsx` (Reader, Study, Notes, the Preach tools, Walk in Victory)
get the whole screen with `--mx-top: 0`; Home and the account pages keep it. The dock's Back from a section's own bar
goes to `/dashboard`. The Walk in Victory PIN screen has no header row. An "Aa" button (`TextSizeControl`) steps text
size: the Reader's phone bar drives `fontSize` (14–34, same as the Text sheet); the Study Engine (results, featured,
guided) zooms the study text with CSS `zoom` (`useStudyTextScale`, localStorage `mos-study-text-scale`), because its
text is set at many fixed sizes. Page files: `lazyPage` reloads once if a page someone is waiting on has not arrived in
12 s (Nina's affiliate page sat blank on her phone; the logs showed the file never came and no error was raised),
`PageLoading` offers Reload after 6 s, and everyday pages (`{ warm: true }` in `App.tsx`) are fetched while idle.

**Stylesheet order — do not flip it.** `main.tsx` imports `App` (and with it every page's CSS)
before the global stylesheets. Moving the globals first made `shell.css` beat Tailwind's
`md:hidden`, so the phone top bar appeared on desktop.

**Page files after a release (2026-12-17).** Load pages with `lazyPage` (`src/lib/lazyPage.ts`), never bare
`React.lazy`. A tab opened before a deploy asks for page files that are gone; `lazyPage` reloads once and keeps the
route's blank loading space until the new version arrives. Do not bring back a `vite:preloadError` listener that calls
`preventDefault()`: Vite then resolves the import with `undefined`, React.lazy crashes, and the member sees "Something
went wrong" flash before the reload (what #131 did; app_errors "reading 'default'" on /auth and /study).

**Checking a signed-in screen without signing in.** Nobody can sign in from a Claude session, and
the Supabase host is outside the session's network. A Playwright harness that stores a fake session
and answers every Supabase call from fixtures makes the signed-in app render locally; it was built
in the session scratchpad on 2026-12-13 (`mock.cjs`, `fixtures.cjs`). It is a layout check, not a
behaviour check: it proves a screen renders and its controls fire, never that real data is right.

### The public site (rebuilt 2026-12-13)

The marketing pages, sign-in, reset-password, onboarding shell and pricing use their own
design system, separate from the app's:

- `src/styles/site.css` — everything is scoped under `.site`. Cormorant Garamond (serif),
  EB Garamond (scripture), Manrope (interface); dark "ink" bands and warm "stone" bands; gold
  as lamplight. Fonts are linked in `index.html`.
- `src/components/site/kit.tsx` — `Site` (nav + footer + page title), `PageHero`, `Tool`,
  `Road` (the timeline), `Pipeline`, `Rails`, `DoesNever`, `PlanCards`, `Films`, `Faq`, `Final`.
- `src/components/site/ArcField.tsx` + `src/data/crossRefArcs.ts` — the homepage motion
  graphic. The arcs are REAL: the 1,000 strongest chapter-to-chapter links in
  `cross_references`, queried from production. Do not replace them with generated numbers.
- `src/components/site/hero3d/` (2026-12-15, owner's choice) — three.js pieces, loaded lazily via `HeroStage`:
  `living` (31,102 verse points forming a sphere, arcs from `crossRefArcs`) beside the home hero, and `lab`
  (the Scriptorium: a John 1:1 study lifting off in five labelled layers) beside "Why it was built". The arc
  chart (`ArcField`) is no longer on the home page. Their verses, Greek, Strong's, G3056 text, cross-reference
  pairs and per-book verse counts were checked against production; keep them that way.
- The phone menu (below 1180px) is an off-canvas panel from the right (`Burger` + `Drawer` in `kit.tsx`, `.s-drawer*` in `site.css`): ink head with the flame and wordmark in one row (owner, 2026-12-16), paper body with lined links, Start free + Sign in, ink foot. Its social row reads `SOCIAL` in `kit.tsx`, empty until real accounts exist; never add a placeholder URL. It is built by hand, not shadcn `Sheet`, because a Sheet portals outside `.site` and loses its tokens.
- `src/components/site/mockups.tsx` — illustrated screens, each captioned as an illustration.
- `src/data/plans.ts` — the one list of plans and prices, used by `/pricing` and the homepage.
- `src/data/testimonials.ts` — the three video slots. `null` shows "Video coming soon".
  Only real people who agreed to appear go here. Never invent a name or a quote.

**Mobile picture placement (owner's rule, 2026-12-16).** Wherever a section sets a picture, video or 3D
piece beside its words, a phone shows eyebrow + heading → picture → the rest, never the picture at a section's
top or bottom. Done in CSS at the end of `site.css`: the words' wrapper gets `display: contents` and the media is
ordered after the heading, so a video or three.js canvas renders once (no hidden duplicate). Covered: `Tool`, the
`PageHero` with an `aside`, the home hero and "Why it was built", the timeline's per-era pictures (`EraPic` sits
between the era's title and text), and any `.s-split` given `mfold`. A split whose second column is a scripture
quote stays as it is. A new two-column picture section must follow the same rule.

Two traps:

1. `.site` resets `button` (no background, no border). **Do not put shadcn `<Button>` inside
   `.site`** — it loses its styling. Where a page needs the tokens without the resets
   (onboarding), use `.site-tokens`. Auth and reset-password put `.site` on the story panel
   only, and leave the form outside it.
2. `MinistryBrand` in `components/SiteNav.tsx` is the APP's brand mark (the sidebar uses it).
   The public site's brand is `Brand` in `kit.tsx`.

**What the public copy may claim — each of these was checked against the code, keep it true:**

- The reference tables (`kjv_strongs`, `lexicon`, `cross_references`) are read by the Bible
  Reader / Verse Reference (`useInterlinear`, `generate-interlinear`). Since 2026-12-14 the
  **Study Engine also reads them, as grounding** (the KJV text, Strong's/lexicon, cross-references
  and concordance are handed to the model before it writes), and verse quotes in two of its tabs
  are corrected to the stored KJV — but the model still WRITES the study, behind a doctrinal gate.
  So "looked up, the same answer every time" is still said of the Reader and Verse Reference
  only; of the Study Engine the honest line is "grounded in the KJV text and Strong's data".
- **The Message Builder drafts a complete manuscript** (`generate-direct` is literally a
  manuscript writer working from the user's own sermons). Never write that it "does not write"
  or that "no AI writes anything". The honest line, and the one the site uses: the user brings
  the burden, scripture and direction; it lays out a working draft in their voice; every line is
  theirs to rewrite; it cannot pray, receive revelation or decide what God is saying.
- The audience is every Christian (owner's direction, 2026-12-13). The public pages, the
  Resource Library and Topics carry no denominational labels (no "Oneness", "Acts 2:38",
  "Pentecost", "Apostolic"). They also never claim to be doctrinally neutral — the copy says
  "a fixed doctrinal framework". **The engine's guardrails are unchanged and stay as specified
  above.** Whether to state the doctrinal position publicly is the owner's open decision.

### Key Hooks
- `useSermonGeneration` — Sermon Builder generation flow
- `useStudyEngine` — Study Engine pipeline
- `useNotesToMessage` — Notes-to-Message pipeline
- `useVictoryAssistant` — Victory companion
- `useWorkspaceSession` — Persists session state (debounced auto-save, restore on mount)

---

## Voice System — Troy's Preaching Profile

The system must learn and replicate Troy's actual thinking patterns, not just surface-level voice traits.

### Voice DNA
- **KJV-only** for all generated content
- **Diagnostic-before-encouraging** tone (expose/diagnose → then encourage)
- **Drumbeat repetition** — reinforcing phrases that build pressure
- **Ellipses for breath pauses** in manuscript format
- **Congregation engagement openers** — direct address to the listener
- **Power statements at section peaks** — declarative, not suggestive

### Preaching Mind Engine (Cognitive Voice Layer)
The system must capture HOW Troy thinks, not just how he sounds:
- **Entry Pattern**: Context-first / revelation-first (NOT generic statements like "We tend to…")
- **Revelation Development**: Parallel systems, law/principle, progressive unveiling
- **Concept Expansion**: Stays deep inside one concept before moving (NOT quick multi-point)
- **Interpretive Habit**: Connects verses, identifies governing laws, moves context → doctrine
- **Governing Metaphor/Law Pattern**: seed/harvest, source/flow, root/fruit, cause/effect, connection/production
- **Application Logic**: Identity shift, internal diagnosis, confrontation
- **Authority Tone**: "This is what it is" / "This is what Jesus is saying" — NOT "we tend to" / "it's possible to"

### Generation Priority Order
1. Voice + cognitive directives (FIRST in prompt)
2. Corrections from `correction_memory`
3. Doctrinal engine
4. Voice Lock + structure
5. KB context (sermon exemplars, NOT for phrase copying)

---

## Known Bugs & Technical Debt

### Critical
- ~~`verses` / `cross_references` / `lexicon` empty~~ — RESOLVED. All three are
  backfilled (31,105 / 589,029 / 14,197). See the reference-data table above. These
  three lines sat here as "Critical" long after the backfill; do not reinstate them
  without a live count.
- External Bible API dependency (`bible-api.com`) — no auth, rate-limited, single point of failure, no retries

### Architectural Debt
- `generate-sermon` (3,446 lines) and `orchestrator` (2,877 lines) are monolithic
- Two parallel study-notes systems: `study_notes` vs `study_notes_v2` — migration incomplete
- Multiple sermon routes all map to same component (legacy URL drift)
- `VictoryDashboard.tsx` and older Victory components remain on disk but are no longer routed
- `generate-interlinear` edge function is actively called from `useChapterInterlinear.ts` for chapter-level interlinear display in the Bible Reader. Do not delete.
- 3 orphaned components on disk: `SmartInsightsPanel`, `SmartSearchPanel`, `bible/StudyPanel`

### Security
- FIXED (2026-12-10): `match_*` functions returned every user's rows when
  `p_user_id` was omitted. Now scoped with `user_id = COALESCE(auth.uid(), p_user_id)`.
  FIXED AGAIN (2026-12-17): that COALESCE still let a visitor with the public key pass
  any `p_user_id` (anon has no `auth.uid()`), and the avatars bucket listed every
  member's id, so anyone could read a member's knowledge base. Now
  `COALESCE(auth.uid(), CASE WHEN auth.role() = 'service_role' THEN p_user_id END)`.
  Do NOT "fix" these by revoking EXECUTE from `anon`/`authenticated` — they are also
  granted to PUBLIC, and `generate-sermon` / `context-interpreter` call them as
  `authenticated`, so revoking silently degrades sermon generation and the Victory
  companion (both treat a failed search as "no matches").
- FIXED (2026-12-10): "Users can update their own subscription" let any user set
  their own plan to `minister_plus`. Policy dropped.
- FIXED (2026-12-17): `avatars` listing closed (own-folder SELECT only; public URLs still serve), 5 MB images only.
- OPEN: 41 "multiple permissive policies" advisor warnings. Deliberately not merged —
  separate named user and admin policies are easier to audit than one compound
  expression. Cosmetic to the advisor only.
- OPEN: 6 storage policies still use bare `auth.uid()` (per-row evaluation). Not
  counted by the advisor; the 191 public policies were wrapped as
  `(SELECT auth.uid())` on 2026-12-10.

---

## RLS Invariant — read this before touching any policy

**Most client and edge-function queries on user-owned tables do not filter by
`user_id`. They rely on RLS to do it.** Adding an admin-wide `SELECT` policy
therefore does not just widen the admin dashboard — it widens *every* unfiltered
query made by that admin's session, anywhere in the app.

This broke six places on 2026-12-10 after `20261210000000_admin_read_policies.sql`
added `Admins can view all <table>` to profiles, sermons, knowledge_base_entries,
voice_profiles, ai_jobs, study_notes_v2 and user_roles:

- My Sermons / Dashboard / Knowledge Base / Voice Profile view / Notes rendered
  **another user's rows** as the admin's own.
- Worse: `voice_profiles` is read with `.maybeSingle()` in four edge functions.
  With two profiles visible, PostgREST **errors** and returns no data. The code
  reads only `.data`, so generation, enhancement, topic ideas and voice evaluation
  ran with **no voice profile at all** — silently, looking like "this user has no
  profile yet".

**Rules:**

1. Before adding or widening any policy, list every reader of that table in BOTH
   `src/` and `supabase/functions/`, and give each one an explicit
   `.eq("user_id", …)`. RLS is a backstop, not the scoping mechanism.
2. Edge functions that build their client from the ANON key plus the caller's
   `Authorization` header execute **as the caller**, so the caller's admin
   policies apply there too. Service-role clients bypass RLS entirely and have
   always needed an explicit filter.
3. `.maybeSingle()` on a user-owned table is a latent bug unless the query is
   owner-filtered: it errors on >1 row rather than returning the first.
4. `.eq("user_id", undefined)` is sent as `user_id=eq.undefined` and Postgres
   rejects it (`22P02 invalid input syntax for type uuid`). Code that reads only
   `.data` swallows that. Guard with `if (!userId)` before querying.

### Auditing this with grep — four ways it has already failed

A regex sweep is not proof. Each of these passed and was wrong:

1. `from("table")` misses `from("study_notes_v2" as any)` — the cast hid a real leak.
2. Sweeping only `src/` misses `supabase/functions/`, where the worst case lived.
3. Cutting a call chain at the first `;` lets an interleaved comment push the real
   `.eq()` past the boundary — this reported correctly-filtered code as broken.
4. Not stopping at array-element boundaries lets a query inside a `Promise.all([…])`
   borrow its **neighbour's** `.eq("user_id", …)` and read as filtered. This is how
   `orchestrator`'s unfiltered `voice_profiles` read was missed twice.

Strip comments, stop the chain at `;` / `),\n` / `])`, exclude write chains
(`.insert`/`.upsert`/`.update`/`.delete`, whose `user_id` sits in the payload), and
hand-check every hit. Prefer querying `pg_policies` and reading the call sites over
trusting a pattern.

## Architecture Decisions & Lessons

1. **Sequential AI pipelines fail at scale.** The original 11-15 step sermon pipeline consistently hit Supabase's edge function timeout. Replaced with async job architecture (`ai_jobs` + `job-dispatcher` + `job-worker`) and a simplified `simple-generate` single-call path.

2. **Simplicity beats sophistication under constraints.** The single-call `simple-generate` with full KB context is more reliable than the multi-stage orchestrator for sermon generation on Lovable's infrastructure.

3. **Diagnose before prescribing.** Troy expects root-cause analysis before any fix is proposed. Don't guess, don't offer workarounds without explaining what's actually broken.

4. **Doctrinal integrity is non-negotiable.** Every AI function must enforce Oneness theology. This is checked at multiple layers: generation prompts, theological guardrails service, doctrinal integrity filter, and output evaluation.

5. **Voice matching is cognitive, not cosmetic.** Matching how Troy *thinks* (entry patterns, revelation development, governing frameworks) matters more than matching how he *sounds* (word choice, cadence). The Preaching Mind Engine captures cognitive patterns from `preaching_mind` JSONB in `voice_profiles`.

---

## Working with This Codebase

### When editing edge functions:
- All edge functions are in `supabase/functions/`
- They run in Deno (TypeScript) — no `npm` packages, use URL imports or Deno-compatible modules
- Claude API calls use direct `fetch` — look for `callAI()` or `callClaude()` helper functions
- System prompts are often 2,000-5,000+ characters — respect the existing prompt architecture
- Always preserve doctrinal guardrails in any function that generates text

### Database access reality — CHANGED 2026-12-11 (migration complete)

**Production now runs on the owner's own Supabase project: `MinistryOS`, ref
`bxsoxypoztuahqffutge`, us-east-2.** Claude sessions have DIRECT access to it
through the Supabase MCP tools (query, migrate, deploy functions, read
`pg_policies`). Verify against the live database rather than inferring from source.

**Hosting:** the production site is `https://getministryos.com`, built by **Netlify**
from this repo. **Netlify's environment variables override the committed `.env`** —
that is what made the repoint possible. Lovable's platform bot
(`gpt-engineer-app[bot]`) rewrites `.env` back to the Lovable Cloud ref within ~90
seconds of any change, because Lovable Cloud is still connected. That rewrite never
reaches production. Do not fight it; set production values in Netlify.

**Lovable's preview (`id-preview--….lovable.app`) still points at Lovable Cloud.** It
is NOT a valid way to judge production behaviour, and work done there writes to the
old database.

**Lovable Cloud (`bhcshmgugozscdkxaqep`) remains as the rollback.** Do NOT use
More → Database → Manage → Settings → Remove: it permanently destroys that database,
its backups, the accounts, storage and the exports.

**Historical note — why verification used to be indirect.** Before the migration the
database was Lovable Cloud, which the owner did not control, so every live fact had
to be obtained by asking Lovable to run it. That indirection is what let a real
defect survive three audits on 2026-12-10: a regex over the source was substituted
for a query against the database. The lesson outlives the constraint —

Consequences, learned the hard way on 2026-12-10:

- a grep over the source is NOT a substitute for querying the database, and "the
  build passes" is not a behavioural check.
- Nobody — not Claude, not Lovable — can sign in as a user. "A signed-in user sees
  only their own rows" must be confirmed by the owner in the running app.
- **Policies created through the Lovable dashboard are not all in
  `supabase/migrations/`.** Never re-declare policies from the migration files as
  though they were the whole truth — read `pg_policies` and ALTER in place. A
  DROP/CREATE rebuild from the files would silently drop whatever is not written
  there.

### Verifying a change (read this before claiming something is checked)

`npx tsc --noEmit` on this project **checks nothing**. `tsconfig.json` is a
solution file: `"files": []` plus references to `tsconfig.app.json` and
`tsconfig.node.json`. Running it bare type-checks zero files and always exits 0.

Demonstrated: a file containing `const broken: number = "not a number"` passes
`npx tsc --noEmit` and fails `-p tsconfig.app.json`.

Use one of these instead:

```
npx tsc --noEmit -p tsconfig.app.json   # the app
npx tsc --noEmit -b                      # app + vite config
npm run build                            # catches syntax tsc can miss
```

Run the build as well as a typecheck. They catch different things: an
unbalanced brace inside an import block passed a typecheck and failed the
build, and `strict` is off, so calling a non-callable value is not flagged
either way — that one reached production.

### When editing frontend:
- Pages are in `src/pages/`
- Components in `src/components/` (organized by feature: `bible/`, `sermon/`, `study/`, `victory/`, etc.)
- Hooks in `src/hooks/`
- Services in `src/services/`
- All styling uses Tailwind + shadcn/ui + the dark navy/gold design system
- TipTap is used for rich text editing (ManuscriptWorkspace)

### When working with the database:
- All tables have RLS — always include `user_id` filters
- Embeddings use pgvector — `match_*` functions do cosine similarity search
- `correction_memory` feeds back into every future generation — respect this learning loop
- `knowledge_base_entries` holds 171 rows, of which only 25 are Troy's — the rest belong
  to the second user. This is why an unfiltered read of this table was so damaging: the
  generation context was mostly somebody else's preaching. ALWAYS filter by `user_id`.

### Priority order for fixes:
1. ~~Backfill `verses`, `cross_references`, `lexicon`~~ — DONE, see above.
2. Record a real cost figure: `ai_usage_events` has never captured a row, so every
   number on the admin dashboard is an estimate. One generation closes this.
3. Lock down the `avatars` bucket (public listing).
4. Resolve the `study_notes` vs `study_notes_v2` split.
5. Clean up dead code (orphaned components, duplicate routes).
6. Consider splitting the monolithic edge functions for testability.

---

## Prompt Conventions for Lovable

When writing prompts for Lovable deployment:
- Be explicit and step-by-step — Lovable executes prompts literally
- Reference exact file paths and function names
- Specify what should NOT change alongside what should
- Test one system at a time — don't combine unrelated changes
- Always verify doctrinal guardrails are preserved after any AI-touching change

**Admin View As (2026-12-16, owner).** An admin or owner can see the app exactly as one member sees it and edit
that member's records (owner, 2026-12-16: "update anything in anyone's account, aside from the Victory PIN"), with
every session and every change logged. Start from Admin → "View as a member" (picker) or a member's page → "View as
this member"; the gold-framed banner at the bottom has Switch and Exit; `/debug/clear-impersonation` clears a stuck session.
- The JWT never changes. `AuthContext` keeps two identities: `user` is the EFFECTIVE one (the viewed member, a
  User-shaped stand-in), `actualUser` the real login. `useIsAdmin`, `AdminGuard`, `canViewAs` and the audit read
  `actualUser`; every data read keys on `user`. Onboarding redirect and first-visit tours are skipped while viewing.
- `src/lib/viewAs.ts` wraps `window.fetch` (installed in `main.tsx`; the Supabase client resolves fetch at call
  time, see `integrations/supabase/client.ts`). While viewing it adds `x-view-as: <impersonation_log.id>` to
  database requests. REST writes go through (with the header) except to the tables in `NO_EDIT_TABLE`; it answers
  403 `view_only` to RPCs not in `READ_RPCS`, every edge function except `generate-interlinear` (so no assistant
  tools, credit spending, Stripe checkout or plan changes), uploads and account (email/password) changes.
- Server: migration `20261216200000_admin_view_as.sql` (`impersonation_log`, RPCs `start_/stop_impersonation`,
  `log_impersonation_page_view`, `list_impersonation_candidates`, `get_impersonation_context`; `_can_impersonate()`,
  `view_as_target()` = header → member only for this admin's open session < 12 h, `effective_uid()`), then
  `20261216220000_view_as_admin_edits.sql`, which rebuilt the policies. Every public RLS table has restrictive
  "View As: only the viewed member" and "View As: deletes only the viewed member"; readable user-owned tables a
  permissive "View As: read the viewed member"; writable ones also "View As: admin edits the viewed member" (FOR ALL)
  and the AFTER trigger `view_as_log_edit` → `log_view_as_edit()`, which writes each change (field from → to,
  skipping timestamps, embeddings, hashes, ciphers) to `impersonation_edits`. The real admin is re-checked on every
  statement through `view_as_target()`. **A new user-owned table needs the same four policies and the trigger**
  (copy the loop in the 220000 migration), or add it to the read-only list there and to `NO_EDIT_TABLE`.
- Billing and plan status while viewing (2026-12-16): `account-billing` and `manage-plan` get the `x-view-as` header
  (`VIEW_READ_FUNCTIONS`); `_shared/viewas.ts` asks `view_as_target()` who is viewed. account-billing shows that member's
  invoices; manage-plan answers only `status` (anything else is 403 `view_only`). The Own key tab shows for an invited
  member while viewing, with save/remove/subscribe disabled; the low-credit prompt is not shown to the viewing admin.
- Read-only while viewing: `user_roles` (not even readable as the member, so the admin's own role checks work),
  `credit_balances`, `credit_ledger`, `subscriptions`, `ai_usage_events`, `ai_jobs`, `ai_job_sections`,
  `app_errors`, `support_*`. Sealed (owner's choice): Walk in Victory (`victory_*`) stays closed behind the member's
  PIN; `byo_plans` and `victory_pin_credentials` are never readable; the trigger `view_as_guard_profiles` refuses
  any change to `profiles.victory_pin_hash` while viewing.
- Reads that go through an edge function (e.g. the voice report via `analyze-voice get_profile`) do not show
  while viewing: functions run as the caller, so they are blocked rather than shown the admin's data.
- Admin → View As log (`/admin/view-as`) lists sessions, duration, pages (paths only) and "Changes made". A saved
  session is restored after a reload only if used within 30 minutes and the caller is still an admin.

**Name and ministerial title (2026-12-16, owner).** `profiles.display_name` is the full name and
`profiles.ministerial_title` the title (Pastor, Bishop, Elder, Evangelist… or free text via "Other"; list in
`src/lib/ministerName.ts`, picker `components/profile/TitleField.tsx`). Set in onboarding (the "name" step, every
role), Settings → Profile and My account. The Overview greets with `greetingName()`: title + last name ("Good
afternoon, Pastor Johnson"), else the first name. The migration filled the title from a leading title word in the name.

**Transactional emails (2026-12-17, owner).** Every email the app sends itself (not Supabase Auth's) is built from
`supabase/functions/_shared/email-templates.ts` (brand tokens at the top, `emailLayout`, badge/table/message/button/steps
blocks, `renderAdminEmail` / `renderConfirmationEmail`; pure, no network) and sent by `_shared/resend.ts` (Resend, with an
Idempotency-Key). From `MinistryOS <noreply@mailappsender.com>` (owner's rule for his projects; getministryos.com is also
verified in Resend); anything sent to a member has Reply-To revtjohnson83@gmail.com and the "not monitored" footer note.
The contact form (`send-contact-email`) saves each submission in `contact_submissions` (unique `request_id` from the form, so
a retry never saves or emails twice; owner/confirmation delivery status per row; admins read, nobody else) before emailing,
keeps the `contact_sends` limits, and answers saved / notified / confirmation honestly. `support-notify` uses the same layout.
Test: `src/test/emailTemplates.test.ts`.

**First-visit section tours (2026-12-16).** `src/components/tour/` (`tours.ts` defines each tour, `SectionTour.tsx` runs it, mounted in `AppLayout`; styles `styles/app/tour.css`). A tour starts the first time a member opens its section (Overview, Reader, Study Engine, Message Builder, Knowledge Base, Notes, Walk in Victory), spotlights real elements, and can be skipped (Skip tour / Esc). Seen state is `profiles.tours_seen` (jsonb, migration `20261216120000`) plus localStorage; Settings → Profile has "Show the guided tours again". To add one, add an entry to `TOURS` with a path, an `anchor()` that exists once the page is ready, and steps with `target()`. Steps whose target is hidden (phone) are skipped. The Victory tour's selectors came from reading source, not a live run (PIN gate).

**API metering (2026-12-16).** Every call to Anthropic or OpenAI is recorded on `ai_usage_events` (user, function, feature,
provider, model, tokens or audio seconds or characters, real cost). `_shared/meter.ts` wraps the global `fetch` once; the
user and feature come from an AsyncLocalStorage context that `withCredits()` (and `withMeter()` for functions without
credits) sets per request, and the request id is also the `credit_ledger.ref`, so a charge can be set against its cost.
A new function that calls a model must be served through `withCredits` or `withMeter`; `src/test/metering.test.ts` fails
otherwise. `job-worker` and `_shared/corpus.ts` record their own labelled rows via `recordUsage`, inside `unmetered()` so
nothing is counted twice. Prices: `MODEL_PRICING` and `computeOpenAiCostUsd` in `_shared/usage.ts`. Admin → Users shows
cost, credits and margin per member (`admin_api_usage_by_user`); the member page breaks it down by feature, model, function
and call (`admin_user_api_breakdown`). Calls before 2026-12-16 were not metered, except jobs; the two study chats the first
trial member made are backfilled as marked estimates.

**Credit balance (2026-12-16).** `CreditPill` (`components/credits/`) shows the balance in the rail (at the top, above Overview) and the phone top bar, linking to `/account` (Usage tab); hidden on Free and for the owner (`useCreditStatus`: low = 20% of the base allowance, min 50; empty = 0). `CreditWatcher` (in `AppLayout`) refreshes `my_credits` after every successful `invokeEdgeFunction`, opens `TopUpDialog` on any 402 `out_of_credits` (events in `lib/creditEvents.ts`), shows a dismissible low/empty prompt, and polls after a Stripe return (`/account?checkout=success`) until the pack credits land. Top-up = `create-checkout {topup}` → webhook `grant_pack_credits`; the server (`withCredits`) is the real stop. The Usage tab lists "What each action costs" from `credit_prices`, filtered by plan.

**Exempt accounts (owner, 2026-12-20).** Not an admin, not billed: `credit_balances.unlimited` (migration
`20261220040000_exempt_accounts.sql`). `spend_credits` still checks the plan's groups, then takes nothing and skips the
rate limit; `credit_summary` returns `unlimited`, which hides the credit pill and low prompts and shows "Exempt account"
on Plan and billing (plan cards hidden). The plan comes from `subscriptions` with no Stripe id. Admin → member page → "Exempt
account" (`ExemptSwitch`, RPC `admin_set_exempt(p_user, p_on, p_plan, p_victory)`). Cost is still metered. First one:
Nina Johnson (Believer + Walk in Victory). Do not fold this into `credit_is_exempt`, which also opens every tool and admin checks.

**Own-key plan (2026-12-16, invite-only).** `byo_plans` (RLS on, no policy; the browser sees only `my_byo()`: eligible, has_key, last4, active) holds an Anthropic key encrypted by `byo-key` (AES-GCM, `_shared/byo.ts`; secret `BYO_KEY_SECRET`, else derived from the service-role key). Admin → a member's page → "Own-key plan" invites them (`admin_set_byo`); Pastor Zotzman is invited. They then get My account → "Own key": fee (half price: Believer $7.49, Minister $17.49; `BYO` in `data/plans.ts`), rough savings (`byoEstimate`), save/remove key, Start my subscription (`byo-key` action `checkout`; fee price looked up by `mos_byo_<plan>_monthly`, created on first use). Until `byo_plans.active` (set by `syncSubscription` from the price metadata `byo=1`) nothing changes for them. Once active and a key is saved: `meter.ts` swaps their key into every Anthropic call (cost to us recorded as 0, real figure in `byo_cost_usd`), `spend_credits` takes no credits for writing tools (`byo_covers`; read aloud and transcription still use the 250-credit monthly allowance, `credit_settings.byo_credits`), and `manage-plan` refuses plan changes. A bad or exhausted key of theirs fails the call; it never falls back to our key.

**Help desk + AI Developer (2026-12-16, owner).** Every member has Help (`/help`, `HelpPage.tsx`; rail under My account,
phone More menu, gold dot on a new reply). Tables `support_tickets` (MOS-00001 numbers), `support_messages` (internal
notes hidden from members by RLS), `support_attachments` (private bucket `support-attachments`, flat under the member's
folder so delete-account removes them), `support_ticket_seen` (badges: `my_support_unread`, `admin_support_unread`).
Triggers stamp identity from `auth.uid()` (a member cannot set status, priority or someone else's user_id), a member's
reply reopens the ticket and re-queues it for the AI Developer, and only a PUBLIC staff/AI reply sets first_response_at.
Emails go through `support-notify` (pg_net from the triggers; owner on new tickets/replies, member on support replies;
never to @example.com/.test/.invalid). Admin → Support (`AdminSupport`, `AdminSupportTicket`).
Admin → AI Developer (`AdminAiDeveloper`, function `ai-developer`, migration `20261216213000`): pg_cron every 2 min
calls `sweep` only while `ai_dev_config.enabled` and a ticket has `ai_state = 'new'`; cron and pg_net authenticate with
the Vault secret `ai_dev_scheduler_token` (`ai_dev_scheduler_token_ok`). It researches with tools bound in code to the
ticket's reporter (never another member), writes `ai_dev_assessments` (classification, recommendation, draft reply,
proposed fix + Claude Code prompt), and sends a reply on its own only when `auto_reply` is on, the recommendation is
answer/ask_reporter and confidence clears the bar. It never changes code, data, credits or billing; approving a fix opens
a GitHub issue if the secret `AI_DEV_GITHUB_TOKEN` is set (also enables its code search/read), else gives the prompt.
Metered as feature `ai_developer` with user_id null (owner cost). All switches ship OFF.
**Founding testers (owner, 2026-12-27).** Invited people get a plan free for 30 days with no card, give a video testimonial, then
half price for life. Nothing on the public site changes. Admin → Founding testers (`AdminFounders`) holds one private single-use
link per person (`/founder/<code>`, `FounderInvite.tsx`, function `founder-invite`), table `founder_invites` (RLS on, no policy;
the browser sees only `my_founder()`). An invite only ever makes a NEW account: a signed-in visitor is told so and offered Sign out. `redeem_founder_invite` sets the plan with no Stripe id and grants one month of the plan's
normal credits (not exempt); pg_cron `end-founder-access` (hourly) returns them to Free after day 30 unless they subscribed. The half
price opens only after an admin presses **Video received**. `create-checkout` decides it from the database: coupon
`mos_founder_half_v1` (50% forever, our products only, made on first use, no promotion code), first payment when the free month ends,
subscription metadata `founder=1` (which skips trial credits in `syncSubscription`). It survives plan changes; `manage-plan` returns
`percent_off` and every screen that prints a member's own price must apply it (`afterPercentOff`). Test: `scripts/smoke/db-founders.sql`.
**Skool members' discount (owner, 2027-01-02).** 30% off MONTHLY Believer/Minister (and Walk in Victory) while someone is a paid member of
his Skool community. One shared link `/skool/<code>` (`SkoolOffer.tsx`), list and link in Admin → Skool members (`AdminSkool`), tables
`skool_links` / `skool_members` (RLS on, no policy), claim RPC `skool_claim`. New plans go through `start-checkout` / `create-checkout`
with `skool: {code, name, email}`; `skool-discount` does lookup, apply (an existing monthly plan), end, restore and the hourly cron sweep.
Coupon `mos_skool_30_v1`; subscription metadata `skool=1`, `skool_member=<row id>`. One discount per person: founders, own-key and exempt
accounts are refused, and `manage-plan` refuses a move to yearly. `end` changes nothing unless the email was accepted; the normal price
starts at the first bill at least 7 days away (California's rule), dates in `_shared/discount.ts`. Prices after a percentage off come from
`centsAfterOff` there, which matches Stripe's rounding. Affiliates still earn on a Skool join that came through their link while
`credit_settings.referral_pays_on_skool` is 1; set it to 0 only after the affiliate agreement is changed and 30 days' notice has run.
Tests: `src/test/skool.test.ts`, `scripts/smoke/db-skool.sql`.
**Pre-launch test sweep (2026-12-17).** `scripts/smoke/` (README there): `public-site.cjs`, `server-guards.cjs`
and `db-tests.mjs` (credits + privacy as rolled-back DO blocks), all safe on production. GitHub runs CI
(`ci.yml`: app type-check, vitest, build; edge `deno check` informational) and `synthetic-monitor.yml` (guards
every 2 h, public pages daily). Rules that came out of it:
- A function that only another of ours calls after charging (notes-to-message, victory-assist,
  context-interpreter, voice-gap-engine, voice-studio; system-audit also lets admins in) starts with
  `onlyFromOurServer(req, cors)` (`_shared/credits.ts`: paid forward or service key) and the caller sends
  `paidHeader()`. Before this, notes-to-message ran Claude for anyone holding the public key, and a signed-in
  member (Free included) could call the others, simple-generate, extract-phrasebook-v2 and job-worker directly
  for uncharged model work. job-worker and extract-phrasebook-v2 now take the service key only; simple-generate
  is `withCredits` (refine = `sermon_edit`, else `sermon` × 6). Every model-calling function a member can reach
  directly must be `withCredits`; `withMeter` alone records cost but stops nobody.
- Deleting an auth user any way (dashboard, admin API) now runs `delete_user_data` (BEFORE DELETE trigger
  `on_auth_user_deleted_cleanup`); 39 user tables have no foreign key to `auth.users`.
- The contact form is limited (3/IP/hour, 2/address/day, 100/day; table `contact_sends`).
- Long voice analyses use `TIMEOUT.LONG_ANALYSIS` (420 s): the paid edge ceiling is ~400 s, not 150 s.
- Signed-in end-to-end run (2026-12-18, owner approved test accounts on production): accounts named
  `mos-e2e-<who>-<ts>@example.com` (support-notify skips example.com) or `delivered+mose2e-…@resend.dev` (Resend's
  test inbox, for auth emails), Stripe test cards, deleted afterwards with delete-account. Ending a trial early
  needs the Stripe key, which only edge functions hold: a temporary function limited to test mode and those
  emails did it, then was deleted. Rules that came out of it: a Stripe event for a deleted account is ignored
  (`syncSubscription`), approving a referral review releases its held credits and gift, an active own-key plan
  with no saved key gets `byo_no_key` (402) instead of spending credits.
- Auth email goes through the `send-auth-email` hook and Resend (since 2026-12-17).

**Launch audit (2026-12-20).** Rules that came out of it:
- The live Stripe account is shared with the owner's other business (Reputation Guardians); the webhook sees its events.
  `isOurSubscription()` (`_shared/stripe-sync.ts`) gates `syncSubscription`, subscription checkouts and `endPlanForCharge`,
  so another business's cancellation or refund never touches a member. Keep every new Stripe handler behind it.
- Stripe ids saved in test mode do not exist in live mode: pass a stored customer through `usableCustomerId()`.
- `_shared/meter.ts` retries Anthropic 429/529 twice (retry-after, capped 10 s) for every function.
- Monthly -> yearly resets to a full month of credits (`grant_plan_credits`, new anchor = new cycle).
- pg_cron `reap-stuck-ai-jobs` (every 5 min) fails stuck jobs for everyone; the refund trigger returns their credits.

**Production readiness audit (2026-12-22, PRs 177, 178, 179).** Rules that came out of it:
- A failed read is never shown as empty, "Free" or zero: hooks throw, pages show `LoadFailed`. Dropped connections read as
  plain words through `displayError`.
- Nothing a member wrote is dropped in silence. A finished message goes into My Sermons by itself (`keepMessage`,
  `SermonBuilder.tsx`; `content.jobId` stops a second recovery); New message and opening another one store first
  (`storeBeforeLeaving`). Notes keep trying and Done stays open on a failed save. A study left while it was written is
  offered on the start screen (`useEarlierStudy`), never opened by itself.
- `useSermons` lists WITHOUT `content` (65 KB each; it was half the database's load). Use `loadSermon(id)` for the text.
  `sermons.preaching_style` is not a column; the style is `content.preaching_style`.
- The Reader takes KJV from bible-api.com for 5 s, then from our own `verses` (`ownKjvChapter`).
- `sameRequest` in job-dispatcher answers a double press with the first job; an empty study is refused before any charge.
  Model answers cut off at the token limit are retried or failed, never saved as finished.
- HTML from a model or a member goes through `safeHtml` before it is set. The site sends a CSP (`public/_headers`): a new
  outside host must be added there.
- Gold text on paper uses `--mx-gold-text` (site: `--gold-text`); the brighter golds fail contrast at text size.
- Capacity on the Micro database: about 640 requests a second. 500 people using the app at once stayed under 1 s for 95%
  of requests, with about 130 MB of memory free. Rollback and restore: `docs/RESTORE.md`.

**The knowledge base it reads** is `app_knowledge` (search: `search_app_knowledge`). Rebuild it after any change that
alters behaviour: edit `docs/app-knowledge/*.md` or this file, then `NODE_USE_ENV_PROXY=1 node scripts/sync-app-knowledge.mjs`.
The sync owns sources repo/engineering/code_index only; admin-written and approved "learned" entries are kept.
