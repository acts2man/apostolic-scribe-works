---
name: Voice Feedback & Self-Correction System
description: Structured feedback capture, AI-driven learning loop, preferred/avoid patterns, feedback-informed generation
type: feature
---
## Architecture
- `voice_feedback` table: stores structured feedback (type, section, selected text, scores, notes)
- `voice_preferences` table: stores learned preferred/avoid patterns with strength scores
- `voice-feedback` edge function handles: submit, process (batch learning), get_learning, suggest_revisions
- Generation pipeline (`generate-sermon`) loads preferences and injects as constraints

## Feedback Flow
1. User gives feedback after generation (tag categories, rate scores, tag phrases)
2. Feedback stored in `voice_feedback` table
3. "Process & Learn" triggers AI analysis of unprocessed feedback
4. AI suggests profile adjustments → stored as `_feedback_adjustments` in voice_profiles JSONB
5. New preferred/avoid patterns created in `voice_preferences`
6. Next generation loads preferences and adjustments into voice block

## Drift Safeguards
- Preference strength starts at 0.5, increments by 0.1, capped at 0.95
- Only preferences with strength ≥ 0.4 are injected into generation
- AI analysis looks for PATTERNS, not single feedback items
- Profile adjustments are APPENDED (not replaced), preserving history
- Recent feedback doesn't erase verified traits from original analysis
