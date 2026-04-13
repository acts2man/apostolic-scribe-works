---
name: Preaching Mind Engine (Service 3)
description: Active AI-powered cognitive engine modeling HOW a user thinks, reasons, and builds truth. Not a voice engine — models cognitive structure. Runs as async AI pass generating burden-specific directives.
type: feature
---

## Architecture
- **analyze-voice Pass 4**: Detects cognitive patterns from uploaded sermons, stores in `preaching_mind` JSONB column on `voice_profiles`
- **generate-sermon Service 3**: Active AI engine that:
  1. Loads stored cognitive profile (entry pattern, revelation development, concept expansion, interpretive habit, burden framing, application logic, governing metaphors)
  2. Runs AI reasoning against CURRENT burden to generate `CognitiveDirectives`
  3. Returns both static profile block AND active directives for THIS specific message
- **notes-to-message**: Active cognitive reasoning for structure/build actions

## 7 Cognitive Dimensions
1. **Entry Pattern** — context-first, revelation-first, doctrine-first, story-first, tension-first
2. **Revelation Development** — parallel systems, law/principle, contrast, doctrinal synthesis, progressive unveiling, analogy chains
3. **Concept Expansion** — deepens one idea, moves quickly, repeats/reinforces, expands by structure, expands by law/logic
4. **Interpretive Habits** — defines terms, connects verses, context→doctrine, doctrine→formation, identifies governing laws
5. **Burden Framing** — by revelation, by problem, by tension, by formation goal
6. **Application Logic** — confrontation, diagnosis, identity shift, exhortation, invitation, practical structure
7. **Governing Frameworks** — seed/harvest, root/fruit, source/flow, cause/effect, corruption/formation, hidden/manifested

## CognitiveDirectives Output (per-message)
Active AI reasoning generates burden-specific directives:
- `entry_strategy` — How THIS preacher would enter THIS message
- `revelation_approach` — How to develop revelation for THIS burden
- `concept_handling` — Deep or wide for THIS concept
- `scripture_reasoning` — How to reason from scripture for THIS topic
- `application_method` — How to bridge truth to listener
- `governing_framework` — What system/metaphor fits THIS burden
- `intensity_shape` — How intensity should build
- `confidence_level` — high/moderate/low

## Data Sources
Sermon transcripts, outlines, notes, voice notes, accepted outputs, rejected outputs, user corrections

## Key Principles
- NOT a voice engine — models cognitive structure
- Do NOT rely on phrase counts or vocabulary matching
- Do NOT confuse "sounds like user" with "thinks like user"
- Active reasoning generates directives PER MESSAGE, not generic
- Influences: Opening generation, Sermon Builder, Notes-to-Message, Burden Interpretation, Preview My Voice
