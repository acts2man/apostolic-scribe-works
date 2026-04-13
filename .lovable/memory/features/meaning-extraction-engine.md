---
name: Meaning Extraction Engine (Service 2)
description: Universal meaning extraction — determines what the user is actually communicating before any drafting or generation begins.
type: feature
---

## Meaning Extraction Engine — Service 2

PURPOSE: Determine what the user is actually communicating before any drafting or content generation begins.

### Must Extract
1. **explicit_burden** — What the user directly stated
2. **implicit_burden** — What's underneath, what they're building toward but haven't articulated
3. **governing_concept** — The single deepest idea at the center
4. **main_tension** — What is unresolved, what false assumption is being confronted
5. **doctrinal_center** — What doctrine or scriptural principle is at stake
6. **formation_goal** — What God is forming through this truth
7. **audience_need** — What the listener is carrying
8. **suggested_direction** — Where the message naturally wants to go

### Extended Detection
- **detected_thinking_pattern** — HOW the preacher is already reasoning
- **implied_governing_framework** — What governing metaphor or law is implied
- **message_skeleton_detected** — What message structure is forming

### Logic Rules
- Distinguish explicit from implicit burden
- Identify the spiritual/theological PROBLEM at center
- Identify the TRUTH that resolves the tension
- Identify what TRANSFORMATION the input aims at
- Preserve nuance — do NOT flatten into generic categories
- Do NOT generate prose, commentary, or polished output
- Tone and goal selectors must NOT override this engine
- Operates BEFORE any tone selection or final drafting

### Integrated In
- **generate-sermon** — Service 2 via `meaningExtractor()`, feeds all downstream services
- **study-engine** — Step 1B via `extractStudyMeaning()`, runs before context engine
- **notes-to-message** — "interpret" action rebuilt as Meaning Extraction Engine

### Legacy Compat
Output includes legacy aliases: burden_statement, problem_to_address, key_truth_to_reveal, governing_truth, deepest_tension, tone_of_message, possible_outcome_for_listener
