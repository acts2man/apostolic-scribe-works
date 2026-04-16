---
name: Voice Coach Thread Persistence
description: Voice Coach conversation persists per-sermon via workspace_sessions; collapse/navigation never erases thread; manual reset only
type: feature
---
- CoachPanel uses `useWorkspaceSession({ sessionType: "voice_studio", workspaceKey: "voice_coach:<sermonId>" | "voice_coach:unbound" })`
- Each sermon gets its own active coaching thread keyed by sermon id
- Auto-restores `conversation_history` on mount; auto-saves on every message change (debounced 1.2s); skips saves while streaming to avoid persisting empty placeholder
- Collapse / view-switch / reload does NOT clear messages — only explicit user action
- Header dropdown (MoreHorizontal icon) exposes 3 controls:
  - **Refresh conversation** — re-hydrates from server (recovers from drift)
  - **Start new conversation** — archives current thread server-side, starts fresh
  - **Clear conversation** — empties thread + persists empty state (destructive, red)
- Sermon draft is never affected by any reset action
