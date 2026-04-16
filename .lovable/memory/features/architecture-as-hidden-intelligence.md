---
name: Architecture as Hidden Intelligence
description: Sermon architecture engines remain active but hidden — sections are flexible/optional/suppressible, voice coach is primary creative engine
type: feature
---
- All sermon sections (scripture, context, tension, revelation, application, prophetic build, altar call, apostolic insight) are now OPTIONAL
- DraftSection has a `suppressed` flag — user can permanently remove sections and they won't return on rebuild
- `initSectionsFromSermon()` respects previous suppressions when rebuilding from a new sermon object
- Sections without content start hidden — architecture suggests, user decides what appears
- Voice Coach system prompt updated: it is now the PRIMARY creative engine, not just a refinement layer
- Coach can generate content inline (skeletons, openings, revelations), user pushes to draft
- Coach has "To Notes" button to convert conversation into draft sections
- Rebuild actions in coach now only show sections that are visible + have content (no rigid section list)
- Architecture engines (meaning extraction, revelation, doctrine, voice) still run behind the scenes via orchestrator
- User can suppress sections via EyeOff button — these sections won't reappear on regeneration
