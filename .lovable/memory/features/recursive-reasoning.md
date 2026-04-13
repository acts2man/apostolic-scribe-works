---
name: Recursive Reasoning + Self-Challenge Layer
description: Orchestrator upgrade enabling dynamic reasoning — self-challenge, stress tests, and controlled engine reruns before final output
type: feature
---

## Recursive Reasoning Layer (v1.1.0)

The orchestrator now supports recursive reasoning across engine stages:

### Self-Challenge System
- Runs before final output on sermon, study, and smart insight flows
- Returns APPROVE / DEEPEN / RECHECK / RED_FLAG outcomes
- Challenges shallow reasoning, false certainty, and doctrinal drift

### Stress Tests (4 types)
1. **Structural** — opening/burden match, movement building, application timing
2. **Revelation** — deepest tension active, explanatory vs revelatory, God-centered
3. **Doctrinal** — imported language, commentary override, theological center
4. **Thinking-Pattern** — user's reasoning skeleton, governing frameworks, entry pattern

### Recursive Pathways
- Self-challenge → meaning_extraction, revelation_engine, scripture_context
- Stress test failures → targeted engine reruns by priority (doctrinal > revelation > structural > thinking)
- Output evaluator → revelation_engine (low depth), scripture_context (low doctrinal integrity)

### Controls
- max_recursion_threshold: 2 (default)
- Time budget check: needs 20s+ remaining
- All recursion logged in recursion_history with cycle/trigger/target/reason
- Pipeline metadata now exposes recursion_count, self_challenge_results, stress_test_results, rerun_flags, blocked_output_reasons

### EnginePayload additions
- recursion_count, recursion_history, self_challenge_results, stress_test_results, rerun_flags, blocked_output_reasons, max_recursion_threshold
