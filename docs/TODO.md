# Ministry OS — open items

Kept here rather than in chat so it survives the session.

## Blocked on a Supabase access token

The token saved on the cloud session's environment for `api.supabase.com` is
invalid (401). Without it, deploying an edge function means retyping the whole
function into a tool call — about 20-35k tokens each, and a real risk of a
silent change inside a prompt. With a valid token it is one command per
function, read straight from this repo.

To fix: supabase.com -> Account -> Access Tokens -> generate (starts `sbp_`),
then add it in the cloud environment's settings as a network secret for
`api.supabase.com`. The in-session secure form cannot save it once a session
has run long.

### Deploys waiting on that token

Repo is correct; these are still running older code.

| function | pending change | size |
|---|---|---|
| **generate-direct** | **reads `voice_preferences` + non-conversational `correction_memory` and pushes them into the cached prefix (see Decision 1). Until this ships, every correction the preacher has given is still inert.** | 44 KB |
| **analyze-voice** | **reads only the 10 curated voice-training messages instead of the whole library, so the confidence figure describes the corpus that actually writes messages. Until this ships, the live report still reads all 25.** | 55 KB |
| voice-studio | "Kingdom OS" -> "Ministry OS" | 29 KB |
| correction-ingestion | same | 24 KB |
| adaptive-profile | same | 36 KB |
| system-audit | same | 10 KB |
| evaluation-harness | same | 20 KB |
| study-engine | same | 115 KB |
| orchestrator | same (4 occurrences) | 140 KB |
| generate-sermon | same (8 occurrences) | 179 KB |
| job-worker | `context_tier` passthrough + 1h cache pricing | 236 KB with shared files |

Already deployed: voice-coach v2, voice-gap-engine v2, generate-direct v3
(v3 predates the standing-rules change in the row above).

job-worker is NOT needed for the depth picker — that works through
`profiles.context_tier`, which generate-direct reads itself. Its pending change
only adds a redundant second path plus correct cache-write pricing on the old
pipeline.

## Decisions (both now resolved — kept for the record and the open sub-item)

### 1. The voice profile does not affect message building

Measured 2026-12-12 against the live database. `generate-direct` (the active
path, because `voice_profiles.use_direct_generation` is true) reads exactly
three user tables: `knowledge_base_entries`, `phrasebook_v2`,
`voice_directions`.

It does NOT read:
- `voice_profiles` at all — the 81% confidence, `preaching_mind` (7 keys),
  tone/cadence/structural profiles. The row's only effect on generation is the
  `use_direct_generation` routing flag.
- `correction_memory` — 83 active rows for the owner.
- `voice_preferences` — 2 rows.

So the confidence score is a vanity metric with respect to writing a message,
and every correction the preacher has given is inert on the active path. The
voice coach says "I'll keep this rule active across future messages", which is
not true of the path that actually writes them.

**Resolved 2026-12-12: feed them in.** `_shared/corpus.ts` now loads
`voice_preferences` and `correction_memory` (excluding `conversational` rows)
and `buildRulesBlock` turns them into a rules block that `generate-direct`
pushes into the cached prefix. Committed, NOT deployed — see the table above.

Still open, and the preacher's call: 82 of the 83 `correction_memory` rows are
raw chat transcript (29,146 chars of questions, a brief for a different sermon,
and a compliment), not rules. Wiring them in as they stand would feed the
generator noise. A one-time distillation pass would turn them into real rules;
until then the rules block is mostly `voice_preferences` (2 rows).

### 2. Consolidate Voice Profile into the Knowledge Base — DONE 2026-12-12

Shipped in `3eda2cf`. Knowledge Base tabs are My Library | Upload | Report.
My Library *is* the voice training: each entry shows whether it is teaching the
voice and at what rank, with a Use/Remove toggle, and "Choose my 10 for me"
sits in the library header. Report carries the confidence reading and voice
preview.

Removed: the Voice Profile page (`/voice-profile` redirects to
`/knowledge?tab=report`), Voice Studio and `useVoiceStudio`, the Record tab,
the Improvement dashboard and its sidebar entry, and `VoiceTrainingPanel`.

Caveat carried over from item 1: the Report still reports a confidence score
the writing path does not read. Honest once generate-direct is deployed with
the rules block; still a vanity metric until then.

## Smaller open items

- `avatars` storage bucket has public listing enabled.
- Leaked-password protection is off in Supabase Auth.
- `handle_new_user` / `handle_new_user_subscription` are callable by anon over RPC.
- `study_notes` vs `study_notes_v2` split is unresolved.
- 19 historical failed jobs in `ai_jobs`.
- `distill-voice` is deployed but has never been run.
- Delete the `zz-deploy-semantics-probe` edge function from the Supabase dashboard.
  It is an inert stub returning 410; no MCP tool can delete a function.
- Orphaned components on disk: `SmartInsightsPanel`, `SmartSearchPanel`, `bible/StudyPanel`,
  plus `audio/AudioRecorder` and `sermon-builder/GuidedStartView`, which are mounted nowhere.
  (Re-checked after the Voice Profile removal: `src/components/voice/` is clean —
  only `VoiceProfileTab`, `VoiceReport` and `report/` remain, all reachable.)
- Enable PITR on the MinistryOS project.
- Revoke `SB_ACCESS_TOKEN`, `TARGET_DATABASE_URL`, `TARGET_SERVICE_ROLE_KEY` from Lovable.
- Legacy Supabase API keys retire early 2027; 31 functions would then need `verify_jwt = false`.
