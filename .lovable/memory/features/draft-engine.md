---
name: Draft Engine (Service 7)
description: Generates sermon prose ONLY from structured reasoning built by Services 2-6. Supports 6 output types. Never invents structure or overrides architecture.
type: feature
---

## Purpose
Generate actual sermon or study prose only AFTER the system has interpreted the burden, matched thinking pattern, extracted revelation, and built structure. This engine writes INSIDE the thought-world already constructed — it does NOT create a new one.

## Inputs (ALL required from prior services)
- **Service 1** — Normalized Input (classified, cleaned)
- **Service 2** — Meaning Object (burden, governing concept, tension, formation goal)
- **Service 3** — Preaching Mind Profile (cognitive directives, voice block)
- **Service 4** — Scripture/Context Object (contextual meaning, key terms, chapter flow)
- **Service 5** — Revelation Object (governing truth, deepest tension, section revelations)
- **Service 6** — Architecture Object (thesis, movements, opening strategy, response direction)
- **Service 12** — Benchmarks
- **Service 13** — Corrections

## Supported Output Types
1. **full_sermon** — Complete sermon with all sections
2. **opening_only** — First 3-5 paragraphs following architecture's opening_strategy
3. **outline** — Structured outline with headings, bullets, scripture refs
4. **message_skeleton** — Index-card level bones (one sentence per section + scripture + transition)
5. **teaching_lesson** — Slower pace, more explanation, intensity stays at level 1-3
6. **altar_call** — Only the response/altar section, built from climax_point

## Movement-to-Section Mapping
- Architecture Movement 1 → revelation1
- Architecture Movement 2 → revelation2
- Architecture Movement 3 → revelation3
- Each section MUST achieve its movement's revelation_goal AND application_goal

## Absolute Rules
- Do NOT invent new structure — follow Architecture (Service 6)
- Do NOT override architecture movements, revelation goals, or application goals
- Do NOT flatten revelation into generic sermon language
- Do NOT add generic preacher filler unless it matches Preaching Mind profile
- Stay inside the established reasoning from Services 2-6
- Opening MUST follow opening_strategy from architecture
- Title should be chosen from or improve on architecture's title_options
