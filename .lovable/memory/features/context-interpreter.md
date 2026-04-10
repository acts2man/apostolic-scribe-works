---
name: Context Interpreter + Embeddings Architecture
description: Vector embeddings with Context Interpreter layer between retrieval and generation — no raw content injection
type: feature
---
## Architecture

INPUT → Embeddings → Context Interpreter → Voice Engine → Generator → Filter

### Database
- `embedding` vector(768) columns on: knowledge_base_entries, victory_knowledge_base, victory_checkins
- `context_usage_log` table for memory feedback loop
- pgvector extension (in `extensions` schema)
- 3 match functions: match_knowledge_base, match_victory_knowledge_base, match_victory_checkins

### Edge Functions
- `generate-embedding` — generates 768-dim vectors via Lovable AI, single + batch modes
- `context-interpreter` — THE critical middle layer:
  - `interpret-for-sermon`: semantic KB search → structured summary (theme, tone, pattern, emphasis, scripture themes)
  - `interpret-for-victory`: semantic KB + check-in search → structured summary + pattern frequency detection

### Context Interpreter Rules
1. Never pass raw content to generation — only structured insights
2. Max 3-5 retrieved items, highest similarity only
3. Each tagged: structure / tone / theme / pattern / scripture
4. Influence weighting: strong / moderate / weak
5. Section-level limits: max 1-2 influences per section
6. Conflict resolution: dominant theme wins

### Auto-Embedding
- Knowledge base entries: embedded on create/update via useKnowledgeBase hook
- Victory KB entries: embedded on create/update via VictoryKnowledgeBase page
- Victory check-ins: embedded on create via useVictoryAssistant hook
- All use `triggerEmbedding()` from useEmbeddings.ts (fire-and-forget, non-blocking)

### Memory Feedback Loop
- `context_usage_log` tracks: source_table, source_id, context_summary, influence_weight, section_used_in, user_reaction
- Future: increase weight of successful patterns, decrease unused/rejected
