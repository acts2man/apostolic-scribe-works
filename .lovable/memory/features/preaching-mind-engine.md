---
name: Preaching Mind Engine
description: Internal engine analyzing HOW a user thinks, reasons, and builds truth — not just how they sound. Entry pattern, revelation development, concept expansion, interpretive habit, burden framing, application logic, governing metaphors.
type: feature
---
## Architecture
- Pass 4 added to `analyze-voice` edge function (parallel with passes 1-3)
- `preaching_mind` JSONB column on `voice_profiles` table
- 7 cognitive dimensions analyzed:
  1. Entry Pattern (context-first, revelation-first, doctrine-first, etc.)
  2. Revelation Development (parallel systems, law/principle, contrast, etc.)
  3. Concept Expansion (deepens one idea vs moves quickly, dwell time)
  4. Interpretive Habit (defines terms, connects verses, context→doctrine, etc.)
  5. Burden Framing (by revelation, by problem, by tension, by formation goal)
  6. Application Logic (confrontation, diagnosis, identity shift, etc.)
  7. Governing Metaphors (seed/harvest, root/fruit, cause/effect, etc.)

## Generation Integration
- `buildVoiceBlock` in generate-sermon includes full PREACHING MIND ENGINE block
- Before writing ANY section, system asks 6 internal questions about how THIS preacher would think
- Burden analysis (Pass 0) now detects: thinking pattern, implied governing framework, message skeleton
- `buildBurdenBlock` includes detected thinking pattern and governing framework

## UI
- New "Preaching Mind Engine" section in VoiceProfileTab between Core Intelligence and Deeper Insights
- 6 IntelCards: Entry Pattern, Revelation Development, Concept Expansion, Interpretive Habit, Burden Framing, Governing Metaphors

## Key Principle
- The system must THINK like the user, not just SOUND like them
- Detect and preserve the user's internal theological logic
- Do NOT convert user input into a generalized "good sermon" pattern
