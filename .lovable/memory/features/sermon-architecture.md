---
name: Multi-Pass Voice-True Sermon Generation — Full Pipeline
description: Pass 0 burden + Pass 0b architecture + Pass 0c revelations + Pass 1 draft + Pass 2 voice refinement + Pass 3 authenticity + Pass 3c validation + Pass 5 clean text — all inline in generate-sermon
type: feature
---
## Architecture
- ALL passes run **inline in `generate-sermon` edge function** — NO context-interpreter dependency
- `context-interpreter` is now **Victory Assistant only** (interpret-for-victory action)
- All AI calls use **Lovable AI Gateway** — NO OpenAI direct calls (except embeddings)
- No generic theme_summary, tone_summary, or pattern_summary — burden analysis is sermon-specific

## Pipeline (exact live sequence)
- **Pass 0**: Burden Interpreter (gemini-3-flash-preview) — direct callAI, no wrapper
- **Pass 0b**: Sermon Architect (gemini-3-flash-preview) — direct callAI
- **Pass 0c**: Section Revelations (gemini-3-flash-preview) — direct callAI
- **Pass 1**: Structure Draft (gemini-2.5-pro) — 12-section architecture
- **Pass 2**: Voice Refinement (openai/gpt-5) — transitions, rhythm, intensity
- **Pass 3**: Authenticity Check (gemini-2.5-flash) — scores voice match
- **Pass 3b** (conditional): Rewrite if voice < 40 OR flow < 50
- **Pass 3c**: Final Voice Validation (gemini-2.5-flash) — strips generic patterns
- **Pass 5**: Clean Text Assembly (gemini-2.5-flash-lite) — flowing sermon text

## Preview My Voice
- Runs the SAME full multi-pass pipeline via `generate-sermon?action=preview`
- Extracts only the requested section (opening, mid_message, closing, altar_call)
- No separate single-pass logic

## Key Principles
- Burden analysis is sermon-specific, NOT generic context interpretation
- No redundant AI calls (theme_summary, tone_summary, pattern_summary eliminated)
- Voice defined by structure/revelation/scripture/application/intensity — NOT phrases
