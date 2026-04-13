---
name: Benchmark Library (Service 12)
description: Gold-standard examples that influence generation and doctrinal review — hidden reference layer for trusted patterns across all engines
type: feature
---

## Purpose
Store trusted gold-standard examples the system references during doctrinal review, sermon generation, study generation, and voice realization. Not a public content library — a hidden internal reference layer.

## Benchmark Categories
- `verse_insight` — correct interpretation of a verse/passage
- `doctrinal_explanation` — doctrinal concept explained correctly
- `opening` — gold-standard or anti-pattern sermon opening
- `burden_interpretation` — how a burden/theme should be understood
- `message_skeleton` — structural pattern for a message
- `study_output` — what a study result should look like
- `correction_pair` — wrong vs corrected example with explanation

## Populated Benchmark Sets (22+ entries)
### Priority 1 (Populated)
- **John 1:1** — Logos as God's self-expression (verse_insight + correction_pair)
- **John 3:5-8** — Born of water and Spirit
- **2 Peter 1:1-10** — Divine nature / formation architecture
- **John 15** — Abiding burden interpretation
- **James 1** — Temptation bait/hook mechanism
- **Job 1** — Divine boast

### Priority 2 (Populated)
- **John 1:14** — Word became flesh
- **Colossians 2:9** — Fullness of Godhead bodily
- **Isaiah 9:6** — Child IS the Mighty God
- **John 14:7-11** — Seen Me = seen the Father
- **1 Timothy 3:16** — God manifest in flesh
- **Acts 2:1-4** — Holy Ghost poured out
- **Matthew 28:19** — Name (singular)
- **Deuteronomy 6:4** — Shema / God is ONE

### Opening Benchmarks (4 entries)
- Correct context-first, correct revelation-first
- Wrong generic opening, wrong retelling opening

### Correction Pairs (5 entries)
- Too generic / flattened burden
- Trinitarian language drift
- Polished instead of revelatory
- Missed governing law
- Wrong opening posture

### Study Output Benchmarks (3 entries)
- John 1:1 smart insight
- Colossians 2:9 doctrinal assistant
- Acts 2:38 topical chain (new birth pattern)

## Storage
- Table: `benchmark_library` with columns: sensitivity_level, source_type, applies_to_engines
- System benchmarks: `is_system = true`, `user_id = null`
- Intelligent loading: matches by scripture_refs overlap, sensitivity level, and correction pairs

## Integration
- Orchestrator `loadRelevantBenchmarks()` — matches by scripture refs, sensitivity, correction pairs
- `buildBenchmarkBlock()` — formats benchmarks into prompt-injectable text
- Injected into sermon, study, smart insight, and refinement flows via `_orchestrator_payload.benchmarkBlock`
