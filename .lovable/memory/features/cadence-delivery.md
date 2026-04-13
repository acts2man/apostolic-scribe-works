---
name: Cadence + Delivery Modeling Layer
description: Models how a user's voice moves — sentence rhythm, repetition, clause stacking, emphasis, pressure curves, pacing, delivery mode shifts
type: feature
---

## Architecture
- Pass 5 added to `analyze-voice` edge function — dedicated cadence analysis pass
- Stored in existing `cadence_profile` JSONB column on `voice_profiles` table
- `buildCadenceBlock()` in orchestrator converts profile into prompt instructions
- Injected into all flows via `_orchestrator_payload.cadenceBlock`

## Cadence Profile Dimensions
- sentence_rhythm (dominant_rhythm, micro_patterns, impact_shortening)
- repetition_mechanics (frequency, type, escalation, purpose, spacing)
- clause_stacking (style, depth, long_to_short_shift)
- emphasis_placement (frequency, position, style)
- pressure_curve (section_pattern, paragraph_build, build_method, release_style)
- transition_cadence (feel, shift_type, pacing)
- delivery_mode_shifts (detected_modes, dominant_mode, sequences)
- pacing_control (dwell_tendency, payoff_delay, slowdown/speedup triggers)

## UI Surface
- 6 cadence analysis cards in VoiceProfileTab (Section C2)
- Cadence traits in WhyThisSoundsLikeYou panel
- Pipeline metadata exposes `cadence_loaded` boolean

## Key Rule
Reproduce MOVEMENT and FEEL, not mimicry. Cadence must never override doctrine.
