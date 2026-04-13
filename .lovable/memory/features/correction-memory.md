---
name: Correction Memory (Service 13)
description: Persists user corrections in structured format with engine-specific targeting, preferred patterns, and confidence levels — system learns from mistakes
type: feature
---

## Purpose
Persist user corrections so the system stops repeating mistakes. Corrections influence future generation engine-specifically, not just globally.

## Schema (correction_memory table)
- `correction_type` — error category (too_generic, wrong_opening, trinitarian_drift, too_shallow, missed_framework, moved_too_fast, sounds_unlike_me, wrong_doctrinal_implication)
- `correction_text` — user's feedback on what went wrong
- `context` — surrounding context when correction was made
- `artifact_type` — what was corrected (sermon, study, prayer, insight, general)
- `preferred_pattern` — what the user wants instead
- `applicable_engines` — which engines this applies to (draft_engine, voice_realization, study_engine, victory_assist, etc.)
- `confidence_level` — how strongly to weight (0.0 to 1.0, default 0.8)
- `applied_count` — how many times this correction has been applied
- `active` — whether correction is still active

## Engine-Specific Application
- **generate-sermon (draft_engine)** — corrections filtered to `draft_engine` or global
- **generate-sermon (voice_realization)** — corrections filtered to `voice_realization` or global
- **study-engine** — corrections filtered to `study_engine` or global
- Global corrections (empty `applicable_engines`) apply everywhere

## Correction Block Format
Sorted by confidence_level DESC, then applied_count DESC. Includes preferred patterns when available. Top 15-20 corrections injected into prompts.

## Store Actions
- `generate-sermon` action `store-correction` — accepts all new fields, defaults `applicable_engines` to `["draft_engine", "voice_realization"]`
- `study-engine` action `store-correction` — accepts all new fields, defaults `applicable_engines` to `["study_engine"]`
