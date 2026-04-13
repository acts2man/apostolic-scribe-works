---
name: Message Architecture Engine (Service 6)
description: Builds sermon structure with movements, revelation goals, and application goals BEFORE any drafting. Preserves Preaching Mind profile. Receives output from Services 2-5.
type: feature
---

## Purpose
Build the STRUCTURE of the message before any sermon prose is written. No Draft Engine call happens until this object exists.

## Inputs (from prior services)
- **Service 2** — Meaning Extraction (burden, tension, governing concept, thinking pattern, framework)
- **Service 3** — Preaching Mind Engine (cognitive directives: entry strategy, revelation approach, concept handling)
- **Service 4** — Scripture / Context Engine (contextual meaning, key terms, chapter flow)
- **Service 5A** — Passage-Level Revelation (governing truth, deepest tension, what God reveals)

## Output Contract
```
title_options: string[]
thesis: string
governing_truth: string
deepest_tension: string
opening_strategy: string  — HOW to enter (not the opening itself)
movements: [{
  movement_number, title, purpose,
  revelation_goal,   — what truth is being uncovered
  application_goal   — how truth becomes personal
}]
climax_point: string
response_direction: string
opening_direction: string  — legacy compat alias for opening_strategy
```

## Pipeline Order (generate-sermon orchestrator)
1. Service 2: Meaning Extraction
2. Service 3: Preaching Mind Engine
3. Service 10: High Sensitivity Detection
4. Service 4: Scripture / Context Engine
5. **Service 5A: Passage-Level Revelation**
6. **Service 6: Message Architecture** ← receives all above
7. Service 5B: Section-Level Revelation (maps onto movements)
8. Service 7: Draft Engine

## Rules
- No polished sermon paragraphs
- No altar call prose
- No generic "Point 1 / Point 2" unless user builds that way
- Movements must PROGRESS — each builds on previous
- Governing truth should be EARNED through movements, not stated upfront
- Preaching Mind cognitive directives MUST shape movement design
- 3-5 movements (not more unless burden demands it)

## notes-to-message Integration
Structure action includes same movement design with `purpose`, `revelation_goal`, `application_goal` per section, plus `opening_strategy`, `climax_point`, `response_direction`.
