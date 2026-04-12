---
name: Study Engine
description: Unified 3-column Bible study workspace with reader, AI study modes, smart insights panel, word study, intelligent search, and parallel translations
type: feature
---

## Architecture
- **3-column layout**: Left sidebar (study modes, saved studies), Center (reader or study results or search), Right (Smart Insights panel)
- **3 view modes**: Reader (scripture text), Study (7 AI study modes), Search (intent-based intelligent search)
- Edge function: `study-engine` with actions: study, deepen, question, verse-insight, word-insight, smart-search
- Database: `study_entries` table with RLS
- Hook: `useStudyEngine` + `useBibleReader`
- Page: `/study-engine`

## Smart Insights Panel
- Auto-fetches verse insights when user clicks a verse in Reader mode
- Surfaces: simple meaning, key words, cross references, context, theological insight, formation insight, governing truth
- Click any word in verse text to get layered word study (simple → original language → deeper insight)

## Intelligent Search
- Intent-based: "What does the Bible say about faith?" returns scriptures, explanation, suggested study paths
- Uses `smart-search` action on edge function

## Study Modes
1. Verse, 2. Word, 3. Passage, 4. Context, 5. Chain, 6. Theme, 7. Character

## Output Styles
- Simple, Deep, Teaching, Preaching, Devotional

## Key Features
- "Take Me Deeper" on any section
- Ask a Question per section
- Parallel translation view
- Inline highlights and notes
- Notes → Message flow to Sermon Builder
- Save studies to database
- Doctrinal foundation: Apostolic/Oneness Pentecostal
