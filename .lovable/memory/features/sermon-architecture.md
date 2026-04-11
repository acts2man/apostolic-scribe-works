---
name: Multi-Pass Voice-True Sermon Generation with Burden + Architecture + Revelations
description: Pass 0 burden analysis + Pass 0b sermon architecture + Pass 0c section revelations + 3-pass generation pipeline via Lovable AI Gateway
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
- **Pass 1**: Structure draft (gemini-2.5-pro) — 12-section architecture guided by burden + architecture + revelations
- **Pass 2**: Voice alignment + spoken rewrite (openai/gpt-5)
- **Pass 3**: Authenticity + flow integrity check (gemini-2.5-flash)
- **Pass 3b** (conditional): Rewrite if voice < 40 OR flow < 50

## Section Revelations Output (Pass 0c)
```json
{
  "section_revelations": [
    {
      "section_title": "",
      "scripture_focus": "",
      "tension": "",
      "revelation": "",
      "application_direction": "",
      "transition_to_next": ""
    }
  ]
}
```

## Key Principles
- Burden analysis prevents "structurally correct but spiritually aimless" output
- Architecture prevents "well-voiced but poorly structured" output
- Section revelations prevent "structurally correct but insight-shallow" output
- Multi-pass prevents "structurally correct but voice-wrong" output
- Sequencing intelligence prevents "phrase collage" output
