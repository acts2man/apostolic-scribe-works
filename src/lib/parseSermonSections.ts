/**
 * Parses a generated sermon blob into named sections based on header keywords.
 * Matches headers like `## OPENING`, `OPENING —`, `**Tension**`, `# Revelation`.
 * Everything before the first recognized header becomes the intro/title card.
 */

export type ParsedSectionId =
  | "opening"
  | "context"
  | "tension"
  | "revelation"
  | "application"
  | "propheticBuild"
  | "altarCall";

export interface ParsedSection {
  id: ParsedSectionId;
  label: string;
  content: string;
}

export interface ParsedSermon {
  title: string;
  intro: string;
  sections: ParsedSection[];
}

// Ordered so more specific matches win (e.g. "prophetic build" before "prophetic")
const HEADER_MATCHERS: Array<{ id: ParsedSectionId; label: string; patterns: RegExp[] }> = [
  {
    id: "opening",
    label: "Opening",
    patterns: [/^opening\b.*$/i, /^intro(?:duction)?\b.*$/i, /^hook\b.*$/i],
  },
  {
    id: "context",
    label: "Context",
    patterns: [/^context\b.*$/i, /^background\b.*$/i, /^setting\b.*$/i],
  },
  {
    id: "tension",
    label: "Tension",
    patterns: [/^tension\b.*$/i, /^the problem\b.*$/i, /^conflict\b.*$/i],
  },
  {
    id: "revelation",
    label: "Revelation",
    patterns: [/^revelation\b.*$/i, /^the truth\b.*$/i, /^insight\b.*$/i],
  },
  {
    id: "application",
    label: "Deep Application",
    patterns: [/^deep application\b.*$/i, /^application\b.*$/i, /^how this applies\b.*$/i],
  },
  {
    id: "propheticBuild",
    label: "Prophetic Build",
    patterns: [/^prophetic build\b.*$/i, /^prophetic\b.*$/i, /^the build\b.*$/i],
  },
  {
    id: "altarCall",
    label: "Altar Call",
    patterns: [/^altar call\b.*$/i, /^closing\b.*$/i, /^invitation\b.*$/i, /^response\b.*$/i],
  },
];

/** Strip common markdown decorations off a potential header line so we can match keywords. */
function stripHeaderDecor(line: string): string {
  return line
    .replace(/^\s*#{1,6}\s*/, "")            // ## HEADING
    .replace(/^\s*\*{1,3}/, "")                // **HEADING
    .replace(/\*{1,3}\s*$/, "")                // HEADING**
    .replace(/^[—–-]+\s*/, "")                  // — HEADING
    .replace(/\s*[—–-]+\s*$/, "")               // HEADING —
    .replace(/^\s*\d+[\).:]\s*/, "")             // 1) HEADING / 1. HEADING
    .trim();
}

function matchHeader(rawLine: string): { id: ParsedSectionId; label: string } | null {
  const stripped = stripHeaderDecor(rawLine);
  if (!stripped || stripped.length > 80) return null;
  // Must look like a header: either the original line had markdown decor,
  // or it's SHORT + ends without typical prose punctuation.
  const looksLikeHeader =
    /^#{1,6}\s/.test(rawLine.trim()) ||
    /^\*\*.+\*\*\s*$/.test(rawLine.trim()) ||
    (stripped.length <= 40 && !/[.!?]$/.test(stripped));
  if (!looksLikeHeader) return null;

  for (const m of HEADER_MATCHERS) {
    if (m.patterns.some((p) => p.test(stripped))) {
      return { id: m.id, label: m.label };
    }
  }
  return null;
}

/**
 * Parse a free-form sermon string into title + sections.
 * If no headers are found, returns a single "revelation" section with the full body.
 */
export function parseSermonIntoSections(raw: string): ParsedSermon {
  const text = (raw || "").replace(/\r\n/g, "\n").trim();
  if (!text) return { title: "", intro: "", sections: [] };

  const lines = text.split(/\n/);

  // Pull off an optional title line (first non-empty line if it looks like a title).
  let title = "";
  let startIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l) { startIdx = i + 1; continue; }
    // Treat a leading `# Title` or a short standalone line before the first section header as title
    if (/^#\s+/.test(l)) {
      title = l.replace(/^#\s+/, "").trim();
      startIdx = i + 1;
    }
    break;
  }

  type Bucket = { id: ParsedSectionId | "__intro"; label: string; lines: string[] };
  const buckets: Bucket[] = [{ id: "__intro", label: "Intro", lines: [] }];

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i];
    const header = matchHeader(line);
    if (header) {
      buckets.push({ id: header.id, label: header.label, lines: [] });
    } else {
      buckets[buckets.length - 1].lines.push(line);
    }
  }

  const intro = buckets[0].lines.join("\n").trim();
  const sections: ParsedSection[] = [];
  const seen = new Set<ParsedSectionId>();
  for (let i = 1; i < buckets.length; i++) {
    const b = buckets[i];
    if (b.id === "__intro") continue;
    // Merge consecutive duplicates of the same section id
    if (seen.has(b.id as ParsedSectionId)) {
      const existing = sections.find((s) => s.id === (b.id as ParsedSectionId));
      if (existing) existing.content = (existing.content + "\n\n" + b.lines.join("\n")).trim();
    } else {
      seen.add(b.id as ParsedSectionId);
      sections.push({ id: b.id as ParsedSectionId, label: b.label, content: b.lines.join("\n").trim() });
    }
  }

  // If no headers matched, bucket everything under revelation so content still flows
  if (sections.length === 0 && (intro || text)) {
    return {
      title,
      intro: "",
      sections: [{ id: "revelation", label: "Revelation", content: intro || text }],
    };
  }

  return { title, intro, sections };
}

/** Map parsed section ids to the DraftSection ids used by DraftCanvas. */
export const PARSED_TO_DRAFT_ID: Record<ParsedSectionId, string> = {
  opening: "context", // "Opening" maps into the Context slot since DraftCanvas has no "opening" section
  context: "context",
  tension: "tension",
  revelation: "revelation",
  application: "application",
  propheticBuild: "propheticBuild",
  altarCall: "altarCall",
};
