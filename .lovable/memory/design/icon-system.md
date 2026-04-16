---
name: Premium Icon System
description: Unified icon language — outline Lucide icons, no emojis, abstract/symbolic not literal
type: design
---
- All section icons centralized in src/components/icons/SectionIcons.tsx
- NO emoji icons anywhere (📖🌍⚡💡🔥🙏 all replaced)
- Style: outline, consistent stroke, geometric/abstract
- Icon mapping: scripture=BookText, context=Layers, tension=GitFork, revelation=Ungroup, application=ArrowDownToLine, build=ChevronsUp, altar=Waypoints, connection=HandHeart, anchor=Anchor, apostolic=Cross, notes=StickyNote
- Forbidden: Heart (use HandHeart), Flame (use ChevronsUp), Swords (use GitFork), Shield (use Anchor), Sparkles (use Ungroup), Target (use Waypoints), Wand2 (use PenLine), PenTool (use PenLine)
- All icons use accent color in active state, muted-foreground default
