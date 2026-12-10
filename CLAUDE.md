# CLAUDE.md — KingdomOS (Apostolic Scribe Works)

## Project Identity

KingdomOS is a ministry operating system for Apostolic/Oneness Pentecostal preachers and Bible students. The platform name is **Apostolic Scribe Works**. It is deployed on **Lovable** with **Supabase** as the backend (Postgres, Auth, Storage, Edge Functions).

The owner (Troy Johnson) is not a developer. All technical work — prompts, architecture, debugging — is driven through Claude. Troy communicates directly, expects honest root-cause diagnosis before solutions are proposed, and will push back firmly if something doesn't work or if a response feels like guessing.

---

## Tech Stack

- **Frontend**: Vite 5 + React 18 + TypeScript + Tailwind CSS + shadcn/ui + Framer Motion + TipTap (rich text editor)
- **Backend**: Supabase (Postgres with pgvector, Auth, Storage, Edge Functions in Deno/TypeScript)
- **AI — Primary**: Anthropic Claude API (direct fetch, no SDK)
  - `claude-sonnet-4-6` (generation, reasoning, voice realization)
  - `claude-haiku-4-5-20251001` (lightweight tasks: evaluation, verification, stress tests)
- **AI — Secondary**: OpenAI (embeddings via `text-embedding-ada-002`, Whisper transcription, TTS with "onyx" voice)
- **Billing**: Stripe (checkout, customer portal, subscription tracking)
- **Codebase**: ~39,700 lines across 46 pages, 32 hooks, 36 edge functions

---

## Three Pillars

### 1. STUDY — Bible Reader + Study Engine
- **Bible Reader** (`/bible`): Chat-driven study surface. Verse data from external `bible-api.com` (KJV/ASV). Strong's interlinear from `kjv_strongs` table (31,102 rows, full KJV). StudyChatPanel on right side. Quick-action chips: Cross-References, Greek-Hebrew, Commentary, Context, Smart Insights.
- **Study Engine** (`/study-engine`): 7 modes (Verse, Word, Passage, Context, Chain, Theme, Character) × 5 output styles (Simple, Deep, Teaching, Preaching, Devotional). 9-step pipeline in `study-engine` edge function (2,178 lines). Companion functions: `study-chat`, `topical-chains`, `word-chain`, `interpretive-perspectives`, `translation-compare`, `doctrinal-insight`, `doctrine-timeline`.

### 2. PREACH — Sermon/Message Builder
- **Message Builder** (`/message-builder`): 3 input modes (Natural, Structured, Voice Coach). Currently simplified to `simple-generate` edge function (single Claude call) replacing a 14-layer pipeline that timed out. Troy's 26 Knowledge Base sermons used for voice/style training. Output sections: scripture, context, tension, revelation, application, prophetic build, altar call, apostolic insight.
- **Manuscript Workspace** (`/manuscript`): Full-screen TipTap rich editor for finished sermons.
- **Voice Profile** (`/voice-profile`): VoiceStudio for recording/upload + coaching. Pipeline: `transcribe-audio` (Whisper) → `analyze-voice` (Claude) → `voice_profiles` + `preaching_mind` JSONB. Supporting functions: `voice-coach`, `voice-feedback`, `voice-evaluate`, `voice-gap-engine`.

### 3. WALK — Victory Assistant
- 4-hub structure: My Walk, My Battles, My Foundation, My Resources
- PIN-locked separately from app auth (`profiles.victory_pin_hash`)
- Check-in flow → embedding → `victory_checkins` (pgvector similarity search)
- Companion chat via `victory-teach` edge function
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
| `knowledge_base_entries` | 27 | Troy's sermon corpus for voice training |
| `ai_jobs` / `ai_job_sections` | 25+ | Async job system for background generation |
| `sermons` / `sermon_results` | 15+ | Generated sermons and parsed sections |

### Critical Data Gaps
| Table | Rows | Impact |
|-------|------|--------|
| `verses` | 3 | Bible Reader survives only because it fetches from external API |
| `lexicon` | 12 | Word-click popups show "no definition" for nearly every Strong's number |
| `cross_references` | 4 | Cross-ref feature is non-functional — Claude has to hallucinate |

### Key DB Functions (SECURITY DEFINER)
- `match_knowledge_base` — pgvector cosine similarity for sermon KB
- `match_victory_checkins` — pgvector similarity for Victory check-ins
- `match_victory_knowledge_base` — pgvector similarity for Victory KB
- `handle_new_user` / `handle_new_user_subscription` — auth triggers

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
- Public: `/`, `/about`, `/features`, `/for-ministers`, `/for-believers`, `/auth`, `/onboarding`
- App (wrapped in `AppLayout` + `AuthProvider`):
  - `/dashboard`, `/journey`
  - `/bible`, `/study`, `/study-engine`
  - `/sermons`, `/message-builder`, `/sermon-builder`, `/messages` (all → `SermonBuilder`)
  - `/voice-profile`, `/knowledge`, `/notes`
  - `/victory`, `/victory/walk`, `/victory/battles`, `/victory/foundation`, `/victory/resources`
  - `/manuscript` (standalone, outside layout)
  - `/admin`, `/admin/audit`, `/settings`

### Design System
- Dark navy `#1a2332` + gold `#c9952b`
- Playfair Display headings, Inter body
- Tailwind semantic tokens in `index.css` and `tailwind.config.ts`
- Never frame as "AI" — always "system / assistant that helps you"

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
- `verses` table: 3 rows — anything querying it directly returns near-empty
- `cross_references` table: 4 rows — cross-ref feature is non-functional
- `lexicon` table: 12 rows — word popups show no definitions
- External Bible API dependency (`bible-api.com`) — no auth, rate-limited, single point of failure, no retries

### Architectural Debt
- `generate-sermon` (3,446 lines) and `orchestrator` (2,877 lines) are monolithic
- Two parallel study-notes systems: `study_notes` vs `study_notes_v2` — migration incomplete
- Multiple sermon routes all map to same component (legacy URL drift)
- 9 legacy Victory routes alongside new 4-hub structure
- `generate-interlinear` edge function is actively called from `useChapterInterlinear.ts` for chapter-level interlinear display in the Bible Reader. Do not delete.
- 3 orphaned components on disk: `SmartInsightsPanel`, `SmartSearchPanel`, `bible/StudyPanel`

### Security (Supabase linter — 11 warnings)
- `avatars` bucket: public listing enabled — should lock down
- 5 SECURITY DEFINER functions callable by `anon` — should `REVOKE EXECUTE FROM anon`

---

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
- `knowledge_base_entries` contains Troy's 27 sermons — these are the voice training corpus

### Priority order for fixes:
1. Backfill `verses`, `cross_references`, `lexicon` tables
2. Lock down security (avatars bucket, anon function access)
3. Resolve `study_notes` vs `study_notes_v2` split
4. Clean up dead code (orphaned components, duplicate routes)
5. Consider splitting monolithic edge functions for testability

---

## Prompt Conventions for Lovable

When writing prompts for Lovable deployment:
- Be explicit and step-by-step — Lovable executes prompts literally
- Reference exact file paths and function names
- Specify what should NOT change alongside what should
- Test one system at a time — don't combine unrelated changes
- Always verify doctrinal guardrails are preserved after any AI-touching change
