---
name: Meta-Reasoning + Engine Governance Layer
description: Pre-orchestrator decision layer that classifies requests, selects engines, controls depth/recursion/challenge intensity dynamically
type: feature
---

## Engine Governance Layer (v1.2.0)

Sits ABOVE the orchestrator, runs BEFORE any engine executes.

### Request Classification
Classifies into: simple_generation, deep_reasoning, doctrinally_sensitive, voice_sensitive, session_continuation, correction_heavy, low_confidence_input

### Reasoning Depth Modes
- **fast** → simple requests, skip self-challenge/stress tests, use MODEL_MID
- **standard** → normal builds, standard challenge
- **deep** → concept-heavy, full engine stack + recursion
- **high_integrity** → doctrinally sensitive, all engines + aggressive challenge + benchmark required

### Engine Selection Logic
- Fast: normalizer → meaning → draft → voice → evaluator
- Standard: + scripture_context, revelation, doctrinal_filter
- Deep: + preaching_mind, message_architecture
- High integrity: all engines including high_sensitivity_mode + benchmark_compare
- Refinement: partial rerun only (opening fix → architecture+draft+voice, etc.)

### Risk Scoring (6 dimensions)
doctrinal_drift_risk, shallow_reading_risk, genericity_risk, opening_mismatch_risk, thinking_pattern_mismatch, session_drift_risk

### Governance Output
GovernanceDecision attached to EnginePayload, passed to all sub-pipelines via _orchestrator_payload.governance

### Correction Priority Order
1. Current session corrections
2. Correction memory
3. Benchmarks
4. User profile
5. Defaults

### Integration Points
- Orchestrator main handler: runs after input normalization, before flow execution
- All 6 flows receive governance in _orchestrator_payload
- Self-challenge/stress tests gated by governance intensity
- Recursion gated by governance.recursion_allowed
- Pipeline metadata exposes full governance decision
