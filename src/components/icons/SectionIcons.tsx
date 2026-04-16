/**
 * Premium Section Icon System
 * 
 * Unified, abstract, symbolic icons for sermon sections and platform features.
 * All icons use consistent stroke width, geometric language, and balanced visual weight.
 * 
 * Design principles:
 * - Outline style, 1.5px stroke
 * - Geometric/abstract — NOT literal
 * - Recognizable at small sizes
 * - Balanced visual weight across set
 */

import {
  BookText,
  Layers,
  GitFork,
  Ungroup,
  ArrowDownToLine,
  ChevronsUp,
  Waypoints,
  Cross,
  StickyNote,
  Anchor,
  HandHeart,
  type LucideIcon,
} from "lucide-react";

// ── Sermon section icon mapping ──
// Replaces all emoji icons with refined Lucide alternatives

export const SECTION_ICONS = {
  scripture: BookText,       // Text/scripture — open book with lines
  text: BookText,
  title: Anchor,             // Anchor statement — grounding point
  connection: HandHeart,     // Opening connection — empathetic bridge
  context: Layers,           // Context/Story World — layered planes
  tension: GitFork,          // Tension — diverging paths / split
  revelation: Ungroup,       // Revelation — unfolding / expanding forms
  application: ArrowDownToLine, // Deep Application — rooted / internalized
  build: ChevronsUp,         // Prophetic Build — ascending pressure
  propheticBuild: ChevronsUp,
  altar: Waypoints,          // Altar Call — convergence / pathway
  altarCall: Waypoints,
  apostolic: Cross,          // Apostolic Insight — cross symbol
  apostolicInsight: Cross,
  notes: StickyNote,         // Notes — clean note
  extraNotes: StickyNote,
  anchor: Anchor,            // Big line / anchor statement
} as const;

// ── Section label configs (replaces emoji-based SECTION_LABELS) ──
export const SECTION_LABEL_CONFIG = [
  { key: "text", label: "Text", Icon: BookText },
  { key: "title", label: "Title", Icon: Anchor },
  { key: "connection", label: "Connection", Icon: HandHeart },
  { key: "context", label: "Setting", Icon: Layers },
  { key: "tension", label: "Tension", Icon: GitFork },
  { key: "revelation", label: "Revelation", Icon: Ungroup },
  { key: "anchor", label: "Big Line", Icon: Anchor },
  { key: "application", label: "Response", Icon: ArrowDownToLine },
  { key: "build", label: "Build", Icon: ChevronsUp },
  { key: "altar", label: "Altar", Icon: Waypoints },
] as const;

// ── Section target configs for Coach Panel ──
export const SECTION_TARGET_CONFIG = [
  { id: "scripture", label: "Scripture", Icon: BookText },
  { id: "context", label: "Context", Icon: Layers },
  { id: "tension", label: "Tension", Icon: GitFork },
  { id: "revelation", label: "Revelation", Icon: Ungroup },
  { id: "application", label: "Application", Icon: ArrowDownToLine },
  { id: "propheticBuild", label: "Prophetic Build", Icon: ChevronsUp },
  { id: "altarCall", label: "Altar Call", Icon: Waypoints },
  { id: "apostolicInsight", label: "Apostolic", Icon: Cross },
  { id: "extraNotes", label: "Notes", Icon: StickyNote },
] as const;

// ── Voice Coach section chips ──
export const COACH_SECTION_CHIPS = [
  { id: "opening", label: "Opening", Icon: HandHeart },
  { id: "context", label: "Context", Icon: Layers },
  { id: "tension", label: "Tension", Icon: GitFork },
  { id: "revelation1", label: "Revelation 1", Icon: Ungroup },
  { id: "revelation2", label: "Revelation 2", Icon: Ungroup },
  { id: "revelation3", label: "Revelation 3", Icon: Ungroup },
  { id: "application", label: "Application", Icon: ArrowDownToLine },
  { id: "build", label: "Prophetic Build", Icon: ChevronsUp },
  { id: "altar", label: "Altar Call", Icon: Waypoints },
] as const;

/** Render a section icon by key */
export function SectionIcon({ 
  section, 
  className = "h-4 w-4" 
}: { 
  section: keyof typeof SECTION_ICONS; 
  className?: string;
}) {
  const Icon = SECTION_ICONS[section];
  if (!Icon) return null;
  return <Icon className={className} />;
}

export default SECTION_ICONS;
