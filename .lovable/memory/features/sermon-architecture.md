---
name: Multi-Pass Voice-True Sermon Generation
description: 3-pass generation pipeline (structure → voice alignment → authenticity check) with KB integration and voice match scoring
type: feature
---
## Architecture
- `generate-sermon` edge function has two modes:
  - **Multi-pass (voice active)**: 3 sequential AI calls returning JSON with `_voiceMatch` metadata
    - Pass 1: Structure draft (gemini-3-flash-preview) — follows 12-section architecture
    - Pass 2: Voice alignment + spoken rewrite + cadence calibration (openai/gpt-5) — rewrites to match voice DNA
    - Pass 3: Authenticity check (gemini-2.5-flash) — scores voice match, flags non-native phrases
    - Pass 3b (conditional): Rewrite if authenticity score < 40
  - **Single-pass streaming (no voice)**: Standard streaming generation with KB context
- Knowledge base entries are fetched and ranked by relevance (topic, scripture, tags) for ALL generation modes
- Voice profile from `voice_profiles` table injected as constraint system

## 12-Section Sermon Architecture
1. Scripture Text (KJV, authority first)
2. Title (short, weighty, memorable)
3. Opening Connection (pastoral, warm, invitational)
4. Context / Story World (vivid, patient, immersive)
5. Tension (internal spiritual struggle)
6. Revelation Movement 1 → 2 → 3 (progressive depth)
7. Anchor Statement (one unforgettable line)
8. Deep Application (emotional, spiritual, practical)
9. Prophetic Build (rising urgency, keep tenderness)
10. Altar Call (invitational, never accusatory)

## Voice Match Metadata
- `_voiceMatch` on every voice-true generation
- Scores: overall, voice_match, spoken_quality, pacing, authenticity (0-100)
- Lists: strengths, weaknesses, non_native_found, traits_applied, traits_missing

## Key Principles
- Multi-pass prevents "structurally correct but voice-wrong" output
- Pass 2 uses GPT-5 for voice mimicry; Pass 3 uses Gemini Flash for fast evaluation
- Non-streaming for voice mode (longer but better)
- Wave pattern: calm→connection→context→tension→revelation→anchor→application→build→altar
- Tone filter: pastoral, revelation-driven, never accusatory, never generic
