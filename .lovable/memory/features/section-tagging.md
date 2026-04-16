---
name: Section Tagging System
description: Voice Coach uses hidden SERMON_BLOCK tags to label sermon content by section type for precise draft transfer
type: feature
---
- Voice Coach system prompt instructs AI to wrap sermon-ready content in `<!-- SERMON_BLOCK section="..." -->` tags
- Valid section types: scripture, context, tension, revelation, application, propheticBuild, altarCall, apostolicInsight, extraNotes
- CoachPanel parses tags after streaming completes, stores as `sermonBlocks` on each message
- Tagged messages show smart "Send to [Section]" buttons per block; untagged fall back to manual section chooser
- Display text strips tags via `stripSermonTags()` — user never sees the markup
- Fallback `extractSermonContent()` still exists for untagged legacy responses
