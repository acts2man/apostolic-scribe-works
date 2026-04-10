---
name: Multi-Pass Voice-True Sermon Generation
description: 3-pass generation pipeline with sequencing intelligence, thought development modeling, de-polishing, concept delay, and flow integrity validation
type: feature
---
## Architecture
- `generate-sermon` edge function has two modes:
  - **Multi-pass (voice active)**: 3 sequential AI calls returning JSON with `_voiceMatch` metadata
    - Pass 1: Structure draft (gemini-3-flash-preview) — 12-section architecture + context lock classification + sequencing rules + thought development
    - Pass 2: Voice alignment + spoken rewrite + natural thought simulation (openai/gpt-5) — anti-phrase-stacking, one-thought-per-paragraph, build-before-burst, de-polishing, concept delay
    - Pass 3: Authenticity + flow integrity check (gemini-2.5-flash) — scores voice match AND flow
    - Pass 3b (conditional): Rewrite if voice < 40 OR flow < 50
  - **Single-pass streaming (no voice)**: Standard streaming with KB context + all rules
- Knowledge base entries ranked by relevance for ALL modes
- Voice profile from `voice_profiles` table injected as constraint system

## 13 Sequencing & Authenticity Rules
1. **No Phrase Stacking** — never back-to-back strong lines without development
2. **One Thought at a Time** — each paragraph develops one central idea
3. **Revelation Timing** — connection before declaration, tension before revelation
4. **Cadence Gap** — breathing room (reflection/question/pause) between intensity
5. **Context Lock** — classify message type (teaching/evangelistic/pastoral/revival/youth), lock tone
6. **Spoken Flow Validator** — check if output sounds spoken vs written collage
7. **Build Before Burst** — idea introduced + tension built before strong lines
8. **De-Polish the Opening** — opening must feel discovered/conversational, NOT crafted/polished
9. **Concept Delay** — build idea naturally, describe effect, THEN optionally name it late
10. **One Idea Expansion** — stay on each idea 2-3 thought groups minimum before moving on
11. **Spoken Language Simplifier** — rewrite anything that sounds written/literary/poetic into natural speech
12. **Controlled Intensity** — high-intensity phrases only after earned buildup, no generic charismatic declarations
13. **Altar Slowdown** — decelerate before altar call: revisit burden, slow pacing, personalize, get quiet

## Thought Development Modeling (Core Layer)
Every idea must progress through stages:
  feeling/observation → reflection → tension/question → gradual realization → THEN statement
- Preacher sounds like they are ARRIVING at ideas, not reciting
- No fully-formed ideas appearing out of nowhere
- Target: raw → real → unfolding → weighty

## 12-Section Sermon Architecture
1. Scripture Text (KJV, authority first)
2. Title (short, weighty, memorable)
3. Opening Connection (pastoral, warm, invitational — DE-POLISHED, conversational)
4. Context / Story World (vivid, patient, immersive)
5. Tension (internal spiritual struggle)
6. Revelation Movement 1 → 2 → 3 (progressive depth, discovered not announced)
7. Anchor Statement (one unforgettable line — DELAYED until earned)
8. Deep Application (emotional, spiritual, practical)
9. Prophetic Build (rising urgency, keep tenderness, controlled intensity)
10. Altar Call (invitational, never accusatory — SLOWED DOWN, personalized)

## Voice Match Metadata
- `_voiceMatch` on every voice-true generation
- Scores: overall, voice_match, spoken_quality, pacing, authenticity, flow_integrity (0-100)
- Lists: strengths, weaknesses, non_native_found, phrase_stacking_instances, traits_applied, traits_missing

## Key Principles
- Multi-pass prevents "structurally correct but voice-wrong" output
- Thought development modeling prevents "polished but inauthentic" output
- Sequencing intelligence prevents "phrase collage" output
- Pass 2 uses GPT-5 for voice mimicry; Pass 3 uses Gemini Flash for evaluation
- Target pattern: feeling → observation → tension → discovery → weight → move forward
- Wave pattern: calm→connection→context→tension→revelation→anchor→application→build→slowdown→altar
