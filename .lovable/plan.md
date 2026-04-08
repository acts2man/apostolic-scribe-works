## Sermon Workflow Upgrade Plan

### 1. Database Migration
- Add `sermon_versions` table (sermon_id, version_label, content, created_at) for snapshots
- Add `prep_stage` column to sermons table (idea, study, outline, develop, finalize)
- Update `status` column values to: idea, in_progress, ready, archived

### 2. Sermon Preparation Flow Tracker
- New `PrepFlowTracker` component — horizontal step indicator showing: Idea → Study → Outline → Develop → Finalize
- Sits above the current guided builder as a high-level workflow view
- Clicking a stage navigates to relevant section (e.g., Study → Bible Reader, Outline → Builder)

### 3. Quick Start Options
- Add quick-start cards at top of Sermon page when no active sermon:
  - "Start From Burden" → opens guided builder at step 1
  - "Start From Scripture" → opens builder with scripture pre-filled
  - "Start From Topic" → opens builder with topic focus
  - "Start From Previous Message" → opens My Sermons picker

### 4. Recent Work Continuity
- Dashboard: "Continue Your Message" card showing last edited sermon with one-click resume
- Sermon page: show recent drafts bar when entering the section

### 5. Message Statuses
- Status badges (Idea, In Progress, Ready to Preach, Archived)
- Status update dropdown in sermon output view and My Sermons list

### 6. Study → Sermon Connection
- Add "Build Sermon From This" button in Bible Reader / Study Tools
- Pre-fills scripture reference into Sermon Builder

### 7. Version Snapshots
- "Save Draft Version" / "Save Final Version" buttons in sermon output
- Version history panel showing saved snapshots with timestamps
- Ability to view/restore previous versions

### 8. Preaching Mode
- Clean, large-text, minimal-UI view of the sermon
- Focus on main points and key scriptures
- Scroll-friendly, distraction-free

### 9. Notes Integration
- Link existing notes to sermons (uses existing `sermon_id` FK on notes table)
- Show linked notes in sermon output view
- Quick-add note from sermon view

### Implementation Order
1. DB migration first (versions table + prep_stage column)
2. Core components (PrepFlowTracker, PreachingMode, QuickStartCards, VersionHistory)
3. Update SermonBuilder, Dashboard, and Study pages
4. Wire everything together
