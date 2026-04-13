---
name: 14-Layer Multi-Engine Architecture
description: Complete internal AI architecture — 14 engines in staged reasoning flow. Reason first → Structure second → Voice third. No single-pass generation allowed.
type: feature
---
## Core Principle
No major output (sermon, study, insight) is generated in a single step. Every output follows staged reasoning: **Reason first → Structure second → Voice third.**

## 14 Layers

### Layer 1 — Input Normalizer
Normalize all inputs into structured object: input_type, raw_text, scripture_refs, user_goal, metadata. Accepts topic, scripture, burden, notes, voice transcript, previous message, study output, victory entry.

### Layer 2 — Meaning Extraction Engine
Extract: explicit burden, implicit burden, governing concept, main tension, doctrinal center, formation goal, audience need.

### Layer 3 — Preaching Mind Engine
Reconstruct how user thinks: entry pattern, revelation style, concept expansion, interpretive habits, governing frameworks, application logic, intensity curve. Stored in `preaching_mind` JSONB on voice_profiles.

### Layer 4 — Scripture / Context Engine
Before any drafting: context analysis, chapter flow detection, lexical support, scripture comparison. Dedicated AI pass.

### Layer 5 — Revelation Engine
Deepest truth extraction: governing truth, deepest tension, what God reveals, what this produces, what shallow readings miss. 7-step hidden reasoning order.

### Layer 6 — Message Architecture Engine
Build structure BEFORE writing: thesis, opening strategy, message flow, key movements, response direction. No draft engine can invent structure.

### Layer 7 — Draft Engine
Generate content using ONLY structured inputs from prior layers. Must NOT invent structure or override reasoning.

### Layer 8 — Theological Guardrails
Scripture-centered, Christ-centered alignment. 5-point hidden reasoning priority.

### Layer 9 — Doctrinal Integrity Filter
Scans for Trinitarian drift, generic commentary, prohibited phrases. Silent revision if any check fails.

### Layer 10 — High-Sensitivity Verse Mode
Stricter reasoning for key doctrinal passages (John 1:1, Acts 2:38, Col 2:9, etc.). Forces pro model. "Deep Insight" badge.

### Layer 11 — Voice Realization Engine
Apply user voice AFTER all reasoning is complete. Uses voice_profiles + voice_preferences + preaching_mind.

### Layer 12 — Benchmark Library
Gold-standard examples stored in `benchmark_library` table. Used during doctrinal review and generation refinement.

### Layer 13 — Correction Memory
Persistent user feedback in `correction_memory` table. Loaded and applied to every future generation. Types: too_generic, not_my_opening, too_trinitarian, missed_governing_law, etc.

### Layer 14 — Output Evaluator
Scores outputs in `output_evaluations` table across: text_fidelity, doctrinal_integrity, revelation_depth, thinking_pattern_accuracy, opening_accuracy, voice_alignment, usefulness.

## Sermon Generation Order
1. Input normalization → 2. Meaning extraction → 3. Preaching mind match → 4. Scripture/context reasoning → 5. Revelation extraction → 6. Message architecture → 7. Draft generation → 8. Theological review → 9. Voice realization → 10. Final formatting → 11. Output scoring → 12. Store corrections

## Study Generation Order
1. Passage normalization → 2. Context extraction → 3. Lexical analysis → 4. Context-governs-meaning → 5. Revelation extraction → 6. Doctrinal sensitivity review → 7. Output by tab → 8. Integrity filter → 9. Final formatting

## Internal Data Contracts
Structured state objects passed between engines — not raw text. Objects: normalized_input, burden_extraction, preaching_mind_profile, scripture_context, revelation_output, message_architecture, correction_record, benchmark_reference, evaluated_output.

## Database Tables
- `benchmark_library` — gold-standard examples (category, content, scripture_refs, tags, confidence_score)
- `correction_memory` — persistent user corrections (correction_type, correction_text, context, applied_count)
- `output_evaluations` — scored outputs (scores JSON, strengths[], weaknesses[], engine_versions)

## Edge Functions Using This Architecture
- `generate-sermon` — full 14-layer pipeline
- `study-engine` — 9-step study pipeline
- `notes-to-message` — preaching mind + corrections integrated
