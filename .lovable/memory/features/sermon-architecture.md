---
name: Multi-Pass Voice-True Sermon Generation — Full Pipeline
description: Pass 0 burden + Pass 0b architecture + Pass 0c revelations + Pass 1 draft + Pass 2 voice refinement + Pass 3 authenticity + Pass 4 formatting
type: feature
---
## Architecture
- ALL edge functions use **Lovable AI Gateway** — NO OpenAI direct calls
- `context-interpreter` edge function handles four actions:
  - `burden-analysis` — Pass 0: understands spiritual burden behind user input
  - `sermon-architect` — Pass 0b: builds sermon architecture from burden analysis
  - `section-revelations` — Pass 0c: produces key revelations per movement before drafting
  - `interpret-for-victory` — Context interpretation for Victory Assistant

## Pipeline
- **Pass 0**: Burden Interpreter (gemini-3-flash-preview) — identifies burden, audience need, truth to reveal, direction, tone
- **Pass 0b**: Sermon Architect (gemini-3-flash-preview) — builds title options, thesis, opening direction, movements, climax, response direction
- **Pass 0c**: Section Revelations (gemini-3-flash-preview) — for each movement: scripture focus, tension, revelation, application direction, transition
- **Pass 1**: Draft (gemini-2.5-pro) — 12-section architecture guided by burden + architecture + revelations. Voice defined by how truth is built, not phrases.
- **Pass 2**: Voice Refinement (openai/gpt-5) — refines transitions, rhythm, intensity curve, revelation flow. No phrase stacking or parody.
- **Pass 3**: Authenticity Check (gemini-2.5-flash) — scores voice match, flow integrity, spoken quality
- **Pass 3b** (conditional): Rewrite if voice < 40 OR flow < 50
- **Pass 4**: Final Formatting (gemini-2.5-flash-lite) — packages into delivery mode: outline, preachable_draft, teaching_manuscript, altar_call_only, closing_only

## Delivery Modes (Pass 4)
- `preachable_draft` — default, skips Pass 4 (already in spoken format)
- `outline` — bullet-style structure with main points and scripture refs
- `teaching_manuscript` — fuller paragraphs, academic transitions, detailed exposition
- `altar_call_only` — only anchor + prophetic build + altar call
- `closing_only` — application + prophetic build + altar call

## Key Principles
- Burden analysis prevents "structurally correct but spiritually aimless" output
- Architecture prevents "well-voiced but poorly structured" output
- Section revelations prevent "structurally correct but insight-shallow" output
- Draft stage builds progressively, not assembles
- Voice refinement sharpens authenticity without parody
- Formatting stage adapts output to delivery context
