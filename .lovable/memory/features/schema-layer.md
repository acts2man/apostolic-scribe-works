---
name: Internal Schema Layer
description: 14 unified TypeScript schemas for engine-to-engine data contracts in the AI orchestration pipeline
type: feature
---
- Canonical types live in `src/types/kingdom-os-schemas.ts` (frontend) 
- Edge function `generate-sermon` has inline `EnginePayloadState` + `createEnginePayload()` carrying master state through all 14 services
- Every engine writes its output to the payload; no downstream engine relies on raw text after normalization
- Schemas: CanonicalInput, MeaningExtraction, PreachingMindProfile, ScriptureContext, RevelationProfile, MessageArchitecture, StudyOutput, DraftOutput, DoctrinalReview, VoiceRealization, BenchmarkRecord, CorrectionRecord, OutputEvaluation, EnginePayload
