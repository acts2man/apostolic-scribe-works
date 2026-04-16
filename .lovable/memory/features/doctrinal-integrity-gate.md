---
name: Doctrinal Integrity Gate (Pre-Output)
description: Pre-display validation layer that scans every study output for Trinitarian/labeling phrases and silently rewrites them through Apostolic Oneness framing before the response leaves the edge function
type: feature
---
## Location
`supabase/functions/study-engine/index.ts` — `applyDoctrinalIntegrityGate()` and `applyDoctrinalIntegrityGateText()`.

## Pipeline position
Runs as the LAST step before `new Response(...)` returns to the client. Layered on top of:
- DOCTRINAL_ENGINE prompt injection (generation-time alignment)
- High-Sensitivity Verse Mode (stricter generation for key verses)
This gate catches anything that leaked through.

## How it works
1. **Detect** — `detectDoctrinalViolations()` walks the entire JSON payload (or prose string) and matches every leaf against `PROHIBITED_PATTERNS` (regex list covering Trinitarian person-distinction language, "God the Son", "Trinity", "triune", and self-labeling phrases like "from an Apostolic perspective", "Oneness theology", "non-Trinitarian", etc.).
2. **Rewrite (LLM)** — If violations exist, sends the full payload + violation list to `MODEL_REPAIR` (`gpt-4o-mini`) with the DOCTRINAL_ENGINE prompt + strict shape-preservation rules. Returns rewritten JSON.
3. **Re-scan** — Loop up to `maxPasses` (default 2) times.
4. **Deterministic fallback** — If LLM rewrite still leaves violations, `deterministicRedact()` regex-replaces every prohibited phrase with safe Oneness-aligned substitutes inline. The user NEVER sees prohibited language.

## Wired into all output actions
- `study` (full pipeline final output)
- `study-progressive` (commentary)
- `study-tab` (greek_hebrew, cross_references, doctrinal, topical_chains)
- `deepen` (Take Me Deeper)
- `question` (prose Q&A — uses text variant)
- `verse-insight`
- `word-insight`
- `smart-search`

## Invisibility rules
- Never tells the user content was rewritten.
- Never labels the framework ("Apostolic", "Oneness", "non-Trinitarian" all stripped).
- Preserves JSON shape exactly so UI rendering doesn't break.
- Logs are server-side only (`[DoctrinalGate]` prefix).
