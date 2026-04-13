---
name: Voice Feedback & Correction Memory System
description: Structured feedback capture, correction memory persistence, preferred/avoid patterns, feedback-informed generation via Layer 13
type: feature
---
## Architecture
- `voice_feedback` table: stores structured feedback (type, section, selected text, scores, notes)
- `voice_preferences` table: stores learned preferred/avoid patterns with strength scores
- `correction_memory` table: stores persistent corrections (correction_type, correction_text, context, applied_count)
- `voice-feedback` edge function handles: submit, process (batch learning), get_learning, suggest_revisions
- Generation pipeline loads preferences AND corrections into voice block (Layers 11 + 13)

## Integration with 14-Layer Architecture
- Layer 13 (Correction Memory) — persistent corrections loaded before every generation
- Layer 11 (Voice Realization) — preferences injected as constraints
- Layer 14 (Output Evaluator) — scores feed back into correction detection

## Feedback Flow
1. User gives feedback after generation
2. Stored in `voice_feedback` table
3. "Process & Learn" triggers AI analysis of unprocessed feedback
4. AI suggests profile adjustments → stored as `_feedback_adjustments` in voice_profiles JSONB
5. New corrections stored in `correction_memory`
6. New preferred/avoid patterns created in `voice_preferences`
7. Next generation loads all three sources

## Drift Safeguards
- Preference strength starts at 0.5, increments by 0.1, capped at 0.95
- Only preferences with strength ≥ 0.4 injected into generation
- AI analysis looks for PATTERNS, not single feedback items
- Corrections track applied_count to measure usage
