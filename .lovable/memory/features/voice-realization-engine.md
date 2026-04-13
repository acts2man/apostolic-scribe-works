---
name: Voice Realization Engine (Service 11)
description: Applies user's preaching voice AFTER reasoning/doctrine/structure are finalized — controls rhythm, transitions, buildup, landing, intensity curve realization
type: feature
---

## Purpose
Apply the user's authentic voice AFTER all reasoning, revelation, and doctrinal review are complete. Makes the output SOUND like the user because the structure already THINKS like the user.

## Controls
1. **Sentence rhythm** — How sentences open, flow, close. Short staccato vs flowing build. Pause placement.
2. **Declarative vs explanatory balance** — When truth is stated boldly vs unfolded through reasoning.
3. **Transition style** — How thoughts flow into each other. Never announced transitions.
4. **Repetition style** — Strategic emphasis vs momentum. How key phrases recur.
5. **Buildup timing** — How long before intensity peaks. Tension accumulation.
6. **Landing style** — How revelatory statements arrive. Abrupt, earned, whispered, declared.
7. **Intensity curve realization** — Shape of emotional energy across the message.

## Does NOT Control
- Doctrinal center (LOCKED)
- Governing truth (LOCKED)
- Structure logic (LOCKED)
- Scripture/context interpretation (LOCKED)
- Application direction (LOCKED)

## Data Sources
- Preaching Mind profile (Service 3 cognitive directives)
- Correction memory
- Voice preferences
- Voice profile data

## Voice Adaptation Weighting (when profile exists)
- Sentence rhythm & cadence: 25%
- Declarative/explanatory balance: 20%
- Transition style: 15%
- Buildup & landing timing: 15%
- Repetition patterns: 10%
- Intensity curve shape: 10%
- Signature language placement: 5%

## Rules
- Do NOT use phrase-matching as primary logic — voice = rhythm + pattern
- Do NOT let style override truth
- Do NOT genericize into broad preacher language
- Do NOT stack known phrases to simulate voice
- Do NOT rewrite from scratch — refine what exists
- Signature language is a 5% finishing touch, not foundation

## Integration
- **generate-sermon** — Service 11, runs in Phase 6 AFTER Services 8+9 (doctrinal review)
- Receives: DraftEngineOutput, PreachingMindOutput, MeaningExtractorOutput, CorrectionRecord[]
- Returns: refined DraftEngineOutput with same structure
