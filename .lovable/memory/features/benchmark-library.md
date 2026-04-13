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
- `sermon_opening` — gold-standard sermon opening pattern
- `burden_interpretation` — how a burden/theme should be understood
- `message_skeleton` — structural pattern for a message
- `study_output` — what a study result should look like
- `correct_example` — "this is correct" reference
- `incorrect_example` — "this is incorrect / rejected" reference

## Initial Benchmark Set (7 entries)
1. **John 1:1** — Logos as God's self-expression (correct + incorrect example)
2. **John 1:14** — God manifest in flesh
3. **John 3:5-8** — Born of water and Spirit
4. **2 Peter 1:1-10** — Partakers of divine nature / formation
5. **John 15** — Abiding is not optional (burden interpretation)
6. **James 1** — Temptation as bait and hook (burden interpretation)
7. **Job 1** — The divine boast (burden interpretation)

## Storage
- Table: `benchmark_library` (already exists)
- System benchmarks: `is_system = true`, `user_id = null`
- User benchmarks: `is_system = false`, `user_id = auth.uid()`

## Integration Points
- **generate-sermon** — Service 12, loaded in `loadProfileData`, injected via `buildBenchmarkBlock`
- **study-engine** — Loaded before tab generation, injected via `buildStudyBenchmarkBlock`
- **victory-assist** — Available through doctrinal filter alignment
- **context-interpreter** — Available through doctrinal filter alignment

## Rules
- Benchmarks INFLUENCE generation — they are quality/doctrinal reference, not copy sources
- System benchmarks are visible to all users (RLS: `is_system = true`)
- Matching is by scripture reference overlap and keyword relevance
- Top 3 most relevant benchmarks are injected into prompts
