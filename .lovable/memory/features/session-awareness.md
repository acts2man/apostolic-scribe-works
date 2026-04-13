---
name: Live Session Awareness
description: Session-aware collaboration layer — tracks burden, corrections, drift, and accepted patterns across turns within a working session
type: feature
---
- DB table: `live_sessions` with active_burden, established truths, accepted/rejected patterns, correction_history, session_confidence, drift_flags
- Orchestrator loads active session per flow type, injects `sessionBlock` into all 6 flows
- Drift detection runs after engine execution, comparing meaning_extraction against established session truths
- Session updates non-blocking after each generation (creates new or updates existing)
- Frontend hook: `useSessionAwareness` for starting/ending sessions, sending corrections, marking patterns
- Session corrections have HIGHER priority than long-term profile preferences
- Schema types: `LiveSessionState` added to EnginePayload in kingdom-os-schemas.ts
