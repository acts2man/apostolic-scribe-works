---
name: Persistent Workspace Sessions
description: Session state persists across navigation — Voice Studio, Sermon Builder, Study Engine auto-save/restore from workspace_sessions table
type: feature
---
- DB table: `workspace_sessions` with session_type, workspace_key, active_payload (jsonb), ui_state, conversation_history, status
- Unique constraint on (user_id, workspace_key) WHERE status='active'
- Hook: `useWorkspaceSession({ sessionType, workspaceKey })` — loads active session, debounced auto-save, clearSession, archiveSession
- Voice Studio: persists full conversation_history + sessionState; restores on mount
- Sermon Builder: persists sermon output, naturalData, burdenAnalysis, builderMode; restores unless incoming handoff (fromStudy/fromNotes)
- Study Engine: persists input, studyMode, outputStyle, viewMode, book, chapter, result data; restores on mount
- Navigation does NOT clear sessions — only explicit "New Session" / handleBack clears
- Save status shown in Voice Studio UI ("Saved", "Session restored")
