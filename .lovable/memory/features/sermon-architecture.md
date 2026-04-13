---
name: 14-Layer Sermon Generation Pipeline
description: Full multi-engine sermon pipeline in generate-sermon edge function. Input normalize → meaning → preaching mind → scripture/context → revelation → architecture → draft → guardrails → voice → format → evaluate → corrections.
type: feature
---
## Architecture
- ALL layers run inline in `generate-sermon` edge function
- All AI calls use **Lovable AI Gateway** — NO direct API calls
- **NO GENERIC FALLBACK** — if no voice profile, user is told to upload content

## Pipeline (14 Layers)
1. **Input Normalizer** — `normalizeInput()` maps topic/scripture/burden into structured NormalizedInput
2. **Meaning Extraction** — burden interpreter extracts explicit/implicit burden, governing concept, tension, formation goal
3. **Preaching Mind Match** — loads `preaching_mind` from voice_profiles, detects thinking pattern in burden
4. **Scripture/Context Engine** — dedicated AI pass for context analysis, chapter flow, lexical support
5. **Revelation Engine** — deepest truth, governing truth, what shallow readings miss
6. **Message Architecture** — thesis, opening strategy, flow, movements, response direction
7. **Draft Engine** — generates content using ONLY structured inputs from layers 1-6
8. **Theological Guardrails** — Christ-centered alignment check
9. **Doctrinal Integrity Filter** — scans for drift, prohibited phrases, shallow interpretation
10. **High-Sensitivity Verse Mode** — stricter reasoning for key passages
11. **Voice Realization** — applies user voice profile, preferences, preaching mind
12. **Benchmark Library** — loads relevant gold-standard examples for reference
13. **Correction Memory** — loads active corrections from correction_memory table
14. **Output Evaluator** — scores across doctrine, depth, voice, usefulness; stores in output_evaluations

## Preview My Voice
- Runs the SAME pipeline via `generate-sermon?action=preview`
- Extracts only the requested section

## Builder UI
- Simplified fields: Topic (required), Scripture, Burden/Context, Tone, Goal
- Progress UI shows labeled steps during generation

## Key Principles
- Reason first. Structure second. Voice third.
- Burden analysis detects: thinking pattern, implied governing framework, message skeleton
- Voice = structure/revelation/scripture/application/intensity — NOT phrases
- No silent fallback to generic generation
