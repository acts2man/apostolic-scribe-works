---
name: Output Evaluator (Service 14)
description: Benchmark-aware evaluation system that scores outputs across 7 categories and auto-generates corrections for the learning loop
type: feature
---

## Purpose
Score and evaluate major outputs for internal quality control. Inform correction memory and future refinement through an automatic feedback loop.

## Score Categories (1-100 each)
1. **text_fidelity** — Scripture accuracy, contextual usage, revelatory intent
2. **doctrinal_integrity** — Oneness alignment, no Trinitarian drift, no prohibited phrases
3. **revelation_depth** — Genuine revelation vs surface explanation
4. **thinking_pattern_accuracy** — Matches user's cognitive patterns (if profile exists)
5. **opening_accuracy** — Context-first pattern, tension-before-resolution
6. **voice_alignment** — Sounds like the user (rhythm, cadence, transitions)
7. **usefulness** — Preachable/usable as-is

## Benchmark Test Cases
John 1:1, John 1:14, John 3:8, Colossians 2:9, Isaiah 9:6, 2 Peter 1:1-10, John 15, James 1, Job 1
When these references are detected in output, MAXIMUM scrutiny is applied.

## Auto-Correction Feedback Loop
- Evaluator suggests up to 3 corrections per output
- Auto-corrections stored with `confidence_level: 0.6` and `source_type: auto_evaluator`
- These corrections influence future generation through Service 13 (Correction Memory)

## Integration
- **generate-sermon** — Runs after voice realization (Phase 6), stores to `output_evaluations`, auto-corrections to `correction_memory`
- **study-engine** — Runs non-blocking after tab generation (Step 9), same storage pattern

## Scoring Guidelines
- 90-100: Exceptional | 75-89: Strong | 60-74: Adequate | 40-59: Significant issues | Below 40: Major failure
