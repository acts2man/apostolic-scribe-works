// Manuscript completeness check for the sermon generation paths.
//
// A generated manuscript is displayed by splitting it into seven named sections
// on their markdown headers (see src/lib/parseSermonSections.ts on the frontend).
// generate-direct and job-worker's Pass 2 scaffold both impose the same seven-header
// output contract. If a generation is cut off (or the model omits a section), the
// manuscript is incomplete and must NOT be saved as if it were finished — a dropped
// "## Altar Call" would be invisible until the preacher reached the pulpit.
//
// This module answers one question: "which of the seven sections would the frontend
// FAIL to recognize in this text?" The matching logic below is a faithful port of the
// frontend parser's header recognition, so a manuscript that passes this check is one
// the frontend will actually render as seven cards. It is intentionally as tolerant as
// the parser (case-insensitive, markdown-decor-stripped, synonym-aware) so it does not
// false-fail a renderable manuscript — trading silent truncation for a spurious failure
// would be its own bug.

// Ordered, and each with the synonyms the frontend accepts. Kept in lockstep with
// HEADER_MATCHERS in src/lib/parseSermonSections.ts.
const SECTION_MATCHERS: Array<{ label: string; patterns: RegExp[] }> = [
  { label: "Opening", patterns: [/^opening\b.*$/i, /^intro(?:duction)?\b.*$/i, /^hook\b.*$/i] },
  { label: "Context", patterns: [/^context\b.*$/i, /^background\b.*$/i, /^setting\b.*$/i] },
  { label: "Tension", patterns: [/^tension\b.*$/i, /^the problem\b.*$/i, /^conflict\b.*$/i] },
  { label: "Revelation", patterns: [/^revelation\b.*$/i, /^the truth\b.*$/i, /^insight\b.*$/i] },
  { label: "Application", patterns: [/^deep application\b.*$/i, /^application\b.*$/i, /^how this applies\b.*$/i] },
  { label: "Prophetic Build", patterns: [/^prophetic build\b.*$/i, /^prophetic\b.*$/i, /^the build\b.*$/i] },
  { label: "Altar Call", patterns: [/^altar call\b.*$/i, /^closing\b.*$/i, /^invitation\b.*$/i, /^response\b.*$/i] },
];

/** Strip common markdown decorations off a potential header line so we can match keywords. */
function stripHeaderDecor(line: string): string {
  return line
    .replace(/^\s*#{1,6}\s*/, "") // ## HEADING
    .replace(/^\s*\*{1,3}/, "") // **HEADING
    .replace(/\*{1,3}\s*$/, "") // HEADING**
    .replace(/^[—–-]+\s*/, "") // — HEADING
    .replace(/\s*[—–-]+\s*$/, "") // HEADING —
    .replace(/^\s*\d+[\).:]\s*/, "") // 1) HEADING / 1. HEADING
    .trim();
}

/** True when a line looks like a header (mirrors the frontend parser's guard). */
function looksLikeHeader(rawLine: string, stripped: string): boolean {
  if (!stripped || stripped.length > 80) return false;
  return (
    /^#{1,6}\s/.test(rawLine.trim()) ||
    /^\*\*.+\*\*\s*$/.test(rawLine.trim()) ||
    (stripped.length <= 40 && !/[.!?]$/.test(stripped))
  );
}

/**
 * Returns the labels of any of the seven required sections that the frontend parser
 * would NOT recognize in `text`, in canonical order. An empty array means all seven
 * are present and the manuscript will render as intended.
 */
export function missingSectionLabels(text: string): string[] {
  const found = new Set<string>();
  const lines = (text || "").replace(/\r\n/g, "\n").split(/\n/);
  for (const line of lines) {
    const stripped = stripHeaderDecor(line);
    if (!looksLikeHeader(line, stripped)) continue;
    for (const m of SECTION_MATCHERS) {
      if (m.patterns.some((p) => p.test(stripped))) found.add(m.label);
    }
  }
  return SECTION_MATCHERS.map((m) => m.label).filter((label) => !found.has(label));
}

/**
 * Builds the user-facing "your message was cut off" line. `missing` is the output of
 * missingSectionLabels; `truncated` is whether stop_reason was "max_tokens". The two
 * can co-occur (cut off AND missing sections) or occur alone (missing a section though
 * the model stopped naturally).
 */
export function incompleteManuscriptMessage(missing: string[], truncated: boolean): string {
  if (missing.length > 0) {
    return `The message was cut off before it finished (missing: ${missing.join(", ")}). Please try generating again.`;
  }
  // Truncated but every header still present — cut off mid-section.
  return "The message was cut off before it finished. Please try generating again.";
}
