---
name: Contrastive Learning Layer
description: Paired-opposites system that teaches engines to distinguish strong vs weak patterns across doctrine, reasoning, openings, voice, and depth
type: feature
---

## Contrastive Learning Layer (v1.0.0)

### Database
`contrastive_pairs` table with RLS — system pairs visible to all, user pairs scoped to owner.

### Categories
opening, reasoning, revelation_depth, doctrine, user_fit, study_output, structure, application, voice_alignment

### Source Types
user_corrected, benchmark_derived, evaluator_derived, admin_curated, correction_memory_derived

### Integration Points
- **Orchestrator loadContext**: loads relevant pairs by scripture refs and engine relevance
- **buildContrastiveBlock**: formats pairs as prompt injection (positive/negative/why)
- **Self-Challenge Layer**: receives contrastive block, checks output against known negative patterns, reports `contrastive_matches`
- **All 6 flows**: contrastiveBlock passed in `_orchestrator_payload` to downstream functions
- **Smart Insight**: contrastive block injected directly into system prompt
- **Pipeline metadata**: exposes `contrastive_pairs_loaded` and `contrastive_categories`

### Initial Training Set (8 system pairs)
1. John 1:1 — self-expression vs Trinitarian Logos
2. John 3:8 — audible evidence vs abstract mystery
3. John 15 — source/flow reasoning vs generic growth
4. James 1 — bait/hook diagnosis vs moral lesson
5. Job 1 — divine boast/platform vs testing
6. Openings — context-first vs generic teacher
7. 2 Peter 1 — architecture/formation vs character checklist
8. User fit — authentic thinking vs generic preacher

### Relationship to Other Systems
- Benchmark Library: "what good looks like" → Contrastive: "how to detect drift toward bad"
- Correction Memory: strong corrections can generate contrastive pairs
- Output Evaluator: can check against negative patterns
- Self-Challenge: uses contrastive matches to trigger DEEPEN/RECHECK
