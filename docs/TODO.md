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
| voice-studio | "Kingdom OS" -> "Ministry OS" | 29 KB |
| correction-ingestion | same | 24 KB |
| adaptive-profile | same | 36 KB |
| system-audit | same | 10 KB |
| evaluation-harness | same | 20 KB |
| study-engine | same | 115 KB |
| orchestrator | same (4 occurrences) | 140 KB |
| generate-sermon | same (8 occurrences) | 179 KB |
| job-worker | `context_tier` passthrough + 1h cache pricing | 236 KB with shared files |

Already deployed: voice-coach v2, voice-gap-engine v2, generate-direct v3.

job-worker is NOT needed for the depth picker — that works through
`profiles.context_tier`, which generate-direct reads itself. Its pending change
only adds a redundant second path plus correct cache-write pricing on the old
pipeline.

## Decisions needed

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

Options: feed corrections/preferences into generate-direct's cached prefix, or
stop promising it in the coach. Feeding them in is cheap (they are short) and
is what the preacher already believes happens.

### 2. Consolidate Voice Profile into the Knowledge Base

Owner's proposal: the Knowledge Base becomes Library (voice training) / Upload /
Report, and Voice Profile stops being a separate destination. Record tab already
removed.

Worth doing, and not only cosmetic: curation currently lives in Voice Profile ->
Voice Training while the messages live in the Knowledge Base, so the Knowledge
Base shows 25 entries with no sign that only 10 matter. The report should also
report on what is actually used (see item 1) rather than a confidence score the
writing path ignores.

## Smaller open items

- `avatars` storage bucket has public listing enabled.
- Leaked-password protection is off in Supabase Auth.
- `handle_new_user` / `handle_new_user_subscription` are callable by anon over RPC.
- `study_notes` vs `study_notes_v2` split is unresolved.
- 19 historical failed jobs in `ai_jobs`.
- `distill-voice` is deployed but has never been run.
- Orphaned components on disk: `SmartInsightsPanel`, `SmartSearchPanel`, `bible/StudyPanel`,
  plus `AudioRecorder` and `GuidedStartView`, which are mounted nowhere.
- Enable PITR on the MinistryOS project.
- Revoke `SB_ACCESS_TOKEN`, `TARGET_DATABASE_URL`, `TARGET_SERVICE_ROLE_KEY` from Lovable.
- Legacy Supabase API keys retire early 2027; 31 functions would then need `verify_jwt = false`.
