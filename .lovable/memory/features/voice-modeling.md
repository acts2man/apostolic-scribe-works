---
name: Deep Voice Modeling System
description: 3-pass forensic analysis extracting opening style, burden pattern, revelation style, scripture handling, transitions, application, intensity, altar call
type: feature
---
## Architecture
- `voice_profiles` table stores rich JSONB data per user (one row, upserted)
- Edge function `analyze-voice` runs 3 parallel AI passes:
  1. Opening Style + Burden Pattern + Revelation Style + Scripture Handling
  2. Transition Style + Application Style + Intensity Curve
  3. Altar Call Pattern + Tone Profile + Signature Language (low priority)
- Uses `google/gemini-2.5-pro` for all analysis
- Confidence CAPPED: <5 uploads max 49%, <8 uploads max 69%
- 9 category-level confidence tracked separately

## Preview Generation
- Infers burden, doctrinal direction, opening pattern, revelation movement
- Generates ORIGINAL wording matching thought process, not phrases
- Supports modes: opening, mid_message, closing, altar_call
- Breakdown shows: Burden Detected, Opening Pattern, Revelation Direction, Scripture Logic, Intensity Level

## Key Principles
- Confidence must be HARD to earn — skeptical by default
- Phrases stored but never dominate generation (5% weight)
- System distinguishes HOW truth is built, not WHAT phrases are used
