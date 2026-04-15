---
name: Adaptive Voice Leaning System
description: Confidence-gated system that increases voice adaptation strength when user evidence is strong, suppressing generic defaults
type: feature
---

## Architecture
- `adaptive-profile` edge function: `get_voice_leaning` action computes Voice Leaning Decision Object
- `orchestrator`: `computeVoiceLeaning()` + `buildVoiceLeaningBlock()` compute leaning at context-load time
- Injected as `voiceLeaningBlock` into generate-sermon draft engine priority stack
- `voice-coach`: computes leaning inline and includes in system prompt for transparency

## Leaning Levels (evidence thresholds)
- **LOW** (<0.35): light adaptation, preserve flexibility
- **MODERATE** (0.35-0.55): structure + reasoning adaptation, begin cadence shaping
- **HIGH** (0.55-0.75): strong entry-pattern, cadence, confrontation, spoken-feel enforcement; suppress generic defaults
- **LOCKED** (>0.75): maximum user-specific fit, minimal generic fallback

## Evidence Score Composition
- Voice profile confidence: 35%
- Preaching mind confidence: 25%
- Adaptive overall confidence: 15%
- Correction confidence: 15%
- Interaction count (cap 50): 5%
- Upload count (cap 5): 5%

## Per-Dimension Enforcement
entry_pattern, reasoning_style, cadence, confrontation_pressure, spoken_feel, concept_dwelling, generic_fallback_suppression

## Suppress Defaults (HIGH/LOCKED)
overly_polished_prose, soft_devotional_phrasing, broad_preacher_language, generic_sermon_transitions, excessive_smoothing, safe_generalized_encouragement

## Key Rule
Doctrine stays universal. Expression adapts per evidence. Never force one house style.
