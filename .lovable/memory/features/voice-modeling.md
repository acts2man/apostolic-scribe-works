---
name: Deep Voice Modeling System
description: 4-pass forensic analysis. Passes 1-3 extract voice traits. Pass 4 is the Preaching Mind Engine extracting cognitive patterns.
type: feature
---
## Architecture
- `voice_profiles` table stores rich JSONB data per user (one row, upserted)
- Edge function `analyze-voice` runs 4 parallel AI passes:
  1. Opening Style + Burden Pattern + Revelation Style + Scripture Handling
  2. Transition Style + Application Style + Intensity Curve
  3. Altar Call Pattern + Tone Profile + Signature Language (low priority)
  4. **Preaching Mind Engine** — Entry Pattern, Revelation Development, Concept Expansion, Interpretive Habit, Burden Framing, Application Logic, Governing Metaphors
- Uses `google/gemini-2.5-pro` for all analysis
- Confidence CAPPED: <5 uploads max 49%, <8 uploads max 69%
- 9 category-level confidence tracked separately
- `preaching_mind` JSONB column stores Pass 4 results

## Preview Generation
- Infers burden, doctrinal direction, opening pattern, revelation movement
- Generates ORIGINAL wording matching thought process, not phrases
- Supports modes: opening, mid_message, closing, altar_call
- Breakdown shows: Burden Detected, Opening Pattern, Revelation Direction, Scripture Logic, Intensity Level

## Key Principles
- Confidence must be HARD to earn — skeptical by default
- Phrases stored but never dominate generation (5% weight)
- System distinguishes HOW truth is built, not WHAT phrases are used
- Preaching Mind Engine ensures system THINKS like the user, not just sounds like them
