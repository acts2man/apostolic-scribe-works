---
name: Multi-Pass Voice-True Sermon Generation
description: 3-pass generation pipeline with sequencing intelligence, anti-phrase-stacking, context lock, and flow integrity validation
type: feature
---
## Architecture
- `generate-sermon` edge function has two modes:
  - **Multi-pass (voice active)**: 3 sequential AI calls returning JSON with `_voiceMatch` metadata
    - Pass 1: Structure draft (gemini-3-flash-preview) — 12-section architecture + context lock classification + sequencing rules
    - Pass 2: Voice alignment + spoken rewrite + natural thought simulation (openai/gpt-5) — anti-phrase-stacking, one-thought-per-paragraph, build-before-burst
    - Pass 3: Authenticity + flow integrity check (gemini-2.5-flash) — scores voice match AND flow (phrase stacking, thought sequencing, revelation timing, intensity gaps)
    - Pass 3b (conditional): Rewrite if voice < 40 OR flow < 50
  - **Single-pass streaming (no voice)**: Standard streaming with KB context + sequencing rules
- Knowledge base entries ranked by relevance for ALL modes
- Voice profile from `voice_profiles` table injected as constraint system

## 10 Sequencing Intelligence Rules
1. **No Phrase Stacking** — never back-to-back strong lines without development
2. **One Thought at a Time** — each paragraph develops one central idea
3. **Revelation Timing** — connection before declaration, tension before revelation
4. **Cadence Gap** — breathing room (reflection/question/pause) between intensity
5. **Context Lock** — classify message type (teaching/evangelistic/pastoral/revival/youth), lock tone
6. **Spoken Flow Validator** — check if output sounds spoken vs written collage
7. **Build Before Burst** — idea introduced + tension built before strong lines
8. **Limit Signature Phrases** — max 1 per section unless voice profile justifies
9. **Natural Thought Simulation** — preacher discovering thoughts, not reciting
10. **Flow Integrity Check** — each section leads naturally to next, no abrupt shifts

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
- Scores: overall, voice_match, spoken_quality, pacing, authenticity, flow_integrity (0-100)
- Lists: strengths, weaknesses, non_native_found, phrase_stacking_instances, traits_applied, traits_missing

## Key Principles
- Multi-pass prevents "structurally correct but voice-wrong" output
- Sequencing intelligence prevents "phrase collage" output
- Pass 2 uses GPT-5 for voice mimicry; Pass 3 uses Gemini Flash for evaluation
- Target pattern: thought → development → tension → reveal → weight → move forward
- Wave pattern: calm→connection→context→tension→revelation→anchor→application→build→altar
