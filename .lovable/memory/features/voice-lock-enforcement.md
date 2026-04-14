---
name: Voice Lock Enforcement Layer
description: Cross-engine enforcement layer that forces law-based reasoning, diagnostic tone, concept dwelling, cadence authenticity, and pressure build — aggressively blocks generic Christian teaching drift
type: feature
---

## Purpose
Move from "good structured output" to high-fidelity reproduction of the user's actual voice, thinking, and delivery mechanics. Not a new engine — an enforcement layer across existing engines.

## Enforcement Areas (12 Parts)
1. **Law-First Reasoning** — Every output governed by underlying law/system/cause-effect. Block "how to live better" framing.
2. **Diagnostic Language** — Block soft/devotional phrasing. Enforce "this is why" / "this is what's happening" style.
3. **Concept Dwelling** — Force system to stay inside a concept until established, explained, turned, reinforced, pressed.
4. **Cadence + Impact** — Short impact sentences, contrast statements, rhythm breaks. Block smooth generic flow.
5. **Pressure Build** — Every message: establish → expose → tighten → confront → press.
6. **Generic Drift Blocker** — Detect/reject devotional tone, filler, cliché, broad statements without mechanism.
7. **Preaching Mind Fidelity** — Verify output reflects user's actual thinking pattern, not generic preacher.
8. **Cadence Authenticity Check** — Verify rhythm breaks, impact statements, sentence variation.
9. **Revelation Depth Check** — Verify uncovering vs explaining.
10. **Output Evaluator Hard Mode** — Heavy penalties for generic drift, heavy rewards for diagnostic clarity.
11. **Recursive Enforcement** — Trigger rerun if any enforcement check fails before user sees output.
12. **Final Expectation** — Output should sound like "this is how this person thinks and speaks", not "a good sermon."

## Integration Points
- **generate-sermon** → `VOICE_LOCK_ENFORCEMENT` constant injected into:
  - Draft Engine (Service 7) system prompt
  - Voice Realization (Service 11) system prompt  
  - Output Evaluator (Service 14) system prompt with scoring modifiers
- **orchestrator** → Updated:
  - Self-Challenge Layer: 7 new voice lock checks (items 14-20)
  - Stress Tests: New TEST 5 (voice_lock) with 7 sub-checks
  - Recursive Rerun priority: voice_lock added between revelation and structural

## Blocked Phrases
"reflect on", "consider", "think about", "let's take a moment", "we are encouraged to", "in our daily lives", "as believers we should", "this reminds us", "we are called to", "God wants us to", "let us remember", "it's important to note"

## Scoring Modifiers (Output Evaluator)
- Devotional phrasing found → -10-20 voice_alignment
- No governing law → -15 thinking_pattern_accuracy
- Quick concept transitions → -10 revelation_depth
- Smooth/even cadence → -15 voice_alignment
- Generic source possible → -20 usefulness
- No pressure build → -10 revelation_depth
- No diagnostic language → -10 thinking_pattern_accuracy
