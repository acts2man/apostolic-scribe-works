---
name: Victory Assistant
description: Scripture-first discipleship system for spiritual battles, check-ins, pattern detection, prayer building, and journaling
type: feature
---
## Victory Assistant — Phase 1 (Core Foundation)

### Database Tables
- `spiritual_profiles` — living spiritual profile per user (battle areas, strengths, growth, triggers, disciplines)
- `victory_checkins` — structured check-ins (battle category, emotions, triggers, scripture, prayer needs, victories)
- `victory_battles` — active/resolved battles with category, intensity, scripture anchors
- `victory_responses` — saved AI-generated 7-section responses
- `victory_prayers` — saved/generated prayers by type (surrender, faith, warfare, repentance, thanksgiving, healing, identity, endurance)
- `victory_journal` — freeform journal entries with tags and scripture refs

### Edge Function: `victory-assist`
Actions: victory-response, generate-prayer, scripture-search, detect-patterns
Pulls from: spiritual_profiles, victory_checkins, victory_battles for context

### Routes
- `/victory` — Dashboard
- `/victory/checkin` — Check-In with AI response
- `/victory/battles` — Battle tracker (active/resolved)
- `/victory/scripture` — Scripture search for situations
- `/victory/prayer` — Prayer builder + saved prayers
- `/victory/journal` — Journal

### Future Phases
- Phase 2: Pattern Insights, improved Spiritual Profile, pathway suggestions
- Phase 3: Guided Victory Pathways with milestones
- Phase 4: Identity Builder, Breakthrough Timeline
- Phase 5: Apostolic Insight Layer (tiered truth model)
