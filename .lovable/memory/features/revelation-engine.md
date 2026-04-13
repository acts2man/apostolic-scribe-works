---
name: Revelation Engine (Service 5)
description: Two-phase revelation engine — passage-level extracts deepest center, section-level maps onto sermon movements. Runs across generate-sermon, study-engine, notes-to-message.
type: feature
---

## Purpose
Move beyond explanation and surface interpretation to identify the DEEPEST REVEALED CENTER of a passage, burden, or study result before any drafting begins.

## Two-Phase Architecture (generate-sermon)
- **Service 5A: Passage-Level Revelation** — Extracts the deepest center of the entire passage/burden
- **Service 5B: Section-Level Revelation** — Maps passage revelation onto each sermon movement

## Core Questions (silently asked)
1. What is the governing truth?
2. What is the deepest tension?
3. What is God revealing about Himself?
4. What is being confronted?
5. What is being formed?
6. What shallow reading would miss the real center?
7. What broader scriptural witness confirms this?

## Output Contract (Passage-Level)
```
governing_truth, deepest_tension, what_god_is_revealing,
what_this_produces, what_shallow_readings_miss, broader_scriptural_witness
```

## Output Contract (Section-Level)
```
section_revelations[{section_title, scripture_focus, governing_truth, tension,
  revelation, application_direction, transition_to_next}]
```

## Revelation Patterns Detected
- Seed → Fruit → Reproduction
- Promise → Participation
- Corruption → Formation
- Faith → Structure → Stability
- Pressure → Exposure → Transformation
- Command → Nature
- Knowledge → Trust → Participation
- Hidden → Manifested
- Root → Fruit

## Integration
- **generate-sermon** — Service 5A (passage) + 5B (sections), runs after Scripture Context + Architecture, before Draft
- **study-engine** — Step 5, runs after Context Governs Meaning (Step 4), includes broader_scriptural_witness
- **notes-to-message** — Revelation reasoning embedded in structure action prompt with 6 core questions

## Rules
- Do NOT fabricate depth
- Do NOT become abstract or mystical
- Stay text-rooted and scripturally coherent
- Build ON prior analysis — do not repeat it
