---
name: Theological Alignment Layer
description: Apostolic Oneness interpretation is the default unlabeled framework across all study outputs and engines
type: feature
---

# Theological Alignment Layer (Apostolic Oneness)

The `DOCTRINAL_ENGINE` constant in every edge function (study-engine, generate-sermon, voice-coach, victory-assist, doctrinal-insight, orchestrator, etc.) carries the platform-wide alignment rules.

## Core principle
Apostolic Oneness theology is the **default unlabeled framework**. The system retrieves source material broadly (commentaries, lexicons, cross-refs) but **rewrites all output** through the framework before returning. Conflicts are resolved silently — the user never sees competing positions.

## Hard rules baked into DOCTRINAL_ENGINE
- Never use labels: "Apostolic perspective", "Oneness theology", "non-Trinitarian", "Trinity", "triune", "persons of the Godhead", "second/third person of the Trinity", "God the Son" (as a separate person), "co-equal persons", "eternally begotten Son" (as person-distinction).
- Use instead: "the one God", "God manifested in flesh", "fullness of God in Christ", "God's self-expression / self-revelation", "Father, Son, Holy Spirit as God revealed in creation, incarnation, and indwelling".
- Logos (John 1:1) = God Himself in expression, never a second divine person.
- Lexical accuracy is preserved; theological framing is rewritten.

## Doctrinal tab field rename
The Doctrinal Insights tab uses `central_revelation` (display: "Central Revelation") instead of the self-labeling `apostolic_distinctives`. The UI in `StudyResults.tsx` accepts both keys for backwards compatibility.

## Take Me Deeper guarantees
The `deepen` action in `study-engine/index.ts` always returns the strict UI shape `{ section_title, deeper_analysis, additional_references[], original_language_notes[], theological_implications, practical_depth }`. Includes:
- Auto-retry via `callAIWithRetry`
- Shape normalization that maps alternate keys
- Strict repair pass with `MODEL_REPAIR` if empty
- Final graceful fallback message so the UI never renders blank
