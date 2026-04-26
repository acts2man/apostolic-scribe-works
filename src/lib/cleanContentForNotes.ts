/**
 * Strip markdown syntax so chat / system content lands in the
 * notes editor as clean, formatted text — never raw `#`, `**`, etc.
 */
export function cleanContentForNotes(text: string): string {
  if (!text) return "";
  return text
    // ATX headings (## Title) → "Title"
    .replace(/^#{1,6}\s+(.+)$/gm, "$1")
    // Horizontal rules
    .replace(/^\s*[-*_]{3,}\s*$/gm, "")
    // Bold (**text** or __text__)
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    // Italic (*text* or _text_) — single markers only
    .replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, "$1$2")
    .replace(/(^|[^_])_(?!\s)([^_\n]+?)_(?!_)/g, "$1$2")
    // Inline code
    .replace(/`([^`]+)`/g, "$1")
    // Bullet markers at line start: "- foo" / "* foo" → "• foo"
    .replace(/^\s*[-*]\s+/gm, "• ")
    // Collapse 3+ blank lines to a single blank line
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
