---
name: Multi-Pass Voice-True Sermon Generation with Burden Interpreter
description: Pass 0 burden analysis + 3-pass generation pipeline via Lovable AI Gateway with sequencing intelligence, thought development modeling, de-polishing, concept delay, and flow integrity validation
type: feature
---
## Architecture
- ALL edge functions use **Lovable AI Gateway** (`https://ai.gateway.lovable.dev/v1/chat/completions`) — NO OpenAI direct calls
- `context-interpreter` edge function handles two actions:
  - `burden-analysis` — Pass 0 for sermon generation (replaced old `interpret-for-sermon`)
  - `interpret-for-victory` — Context interpretation for Victory Assistant
- `generate-sermon` edge function has two modes:
  - **Multi-pass (voice active)**: Pass 0 + 3 sequential AI calls returning JSON with `_voiceMatch` metadata
    - Pass 0: Burden Interpreter (gemini-3-flash-preview) — identifies spiritual burden, audience need, key truth, direction, tone
    - Pass 1: Structure draft (gemini-2.5-pro) — 12-section architecture + burden-guided + context lock + sequencing rules
    - Pass 2: Voice alignment + spoken rewrite (openai/gpt-5) — anti-phrase-stacking, thought development, de-polishing, concept delay
    - Pass 3: Authenticity + flow integrity check (gemini-2.5-flash) — scores voice match AND flow
    - Pass 3b (conditional): Rewrite if voice < 40 OR flow < 50
  - **Single-pass streaming (no voice)**: Streaming with KB context + burden analysis + all rules

## Model Routing (Lovable AI Gateway)
- `google/gemini-2.5-pro` — Sermon generation (Pass 1), voice analysis
- `openai/gpt-5` — Voice mimicry & rewriting (Pass 2, enhance)
- `google/gemini-2.5-flash` — Evaluation, scoring (Pass 3), victory assist, voice feedback
- `google/gemini-2.5-flash-lite` — Classification, formatting
- `google/gemini-3-flash-preview` — Burden analysis (Pass 0)

## Burden Interpreter (Pass 0)
Returns structured JSON:
```json
{
  "burden_statement": "",
  "problem_to_address": "",
  "audience_need": "",
  "key_truth_to_reveal": "",
  "suggested_direction": "",
  "tone_of_message": "",
  "possible_outcome_for_listener": ""
}
```
Rules: scripture-first, no preaching language, no user phrase imitation, think like a preacher preparing

## 13 Sequencing & Authenticity Rules
1. **No Phrase Stacking** — never back-to-back strong lines without development
2. **One Thought at a Time** — each paragraph develops one central idea
3. **Revelation Timing** — connection before declaration, tension before revelation
4. **Cadence Gap** — breathing room between intensity
5. **Context Lock** — classify message type, lock tone
6. **Spoken Flow Validator** — check if output sounds spoken vs written
7. **Build Before Burst** — idea introduced + tension built before strong lines
8. **De-Polish the Opening** — opening must feel discovered/conversational
9. **Concept Delay** — build idea naturally, THEN optionally name it late
10. **One Idea Expansion** — stay on each idea 2-3 thought groups minimum
11. **Spoken Language Simplifier** — rewrite anything that sounds written into natural speech
12. **Controlled Intensity** — high-intensity phrases only after earned buildup
13. **Altar Slowdown** — decelerate before altar call

## Embeddings
- Still uses OpenAI `text-embedding-3-small` for KB semantic search (Lovable AI doesn't support embeddings)
- Embeddings only needed when KB entries exist

## Key Principles
- Burden analysis prevents "structurally correct but spiritually aimless" output
- Multi-pass prevents "structurally correct but voice-wrong" output
- Thought development modeling prevents "polished but inauthentic" output
- Sequencing intelligence prevents "phrase collage" output
