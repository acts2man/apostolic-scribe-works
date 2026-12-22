/**
 * A section that ran out of room must never be shown as if it were finished.
 *
 * Until 2026-12-22 the study tabs ignored the model's "ran out of room" signal, so most
 * Cross References and Topical Chains tabs ended in the middle of a sentence (or of an HTML
 * tag) and some were empty, all marked complete. These helpers cut a truncated piece back to
 * its last whole part. An empty string means nothing whole is left. Pure, no imports.
 */

/** HTML: keep up to the last top-level block that is closed. */
export function wholeHtml(html: string): string {
  const src = html.trim();
  const re = /<(\/?)([a-z][a-z0-9]*)\b[^>]*?(\/?)>/gi;
  const VOID = new Set(["br", "hr", "img", "input", "meta", "link", "wbr"]);
  const open: string[] = [];
  const ends: Array<{ depth: number; at: number }> = [];
  for (const m of src.matchAll(re)) {
    const tag = m[2].toLowerCase();
    if (VOID.has(tag) || m[3]) continue;
    if (!m[1]) { open.push(tag); continue; }
    const i = open.lastIndexOf(tag);
    if (i < 0) continue;
    open.length = i;
    ends.push({ depth: i, at: (m.index ?? 0) + m[0].length });
  }
  if (!open.length) {
    const last = ends.filter((e) => e.depth === 0).pop();
    return last ? src.slice(0, last.at) : "";
  }
  // Cut off inside a block. Keep the whole items already inside it (a chain with four of its
  // six verses is still useful), then close the blocks that were left open.
  for (let depth = open.length; depth >= 0; depth--) {
    const last = ends.filter((e) => e.depth === depth && isItem(src, e.at)).pop();
    if (!last) continue;
    const closers = open.slice(0, depth).reverse().map((t) => `</${t}>`).join("");
    return src.slice(0, last.at) + closers;
  }
  return "";
}

// A block worth ending on: a card, a list, a paragraph section. Not a heading or an inline mark.
function isItem(src: string, at: number): boolean {
  return /<\/(div|section|article|ul|ol|li|table|blockquote)>$/i.test(src.slice(0, at));
}

/** Prose or Markdown: keep up to the last finished sentence, dropping a heading left with nothing under it. */
export function wholeText(text: string): string {
  const src = text.trim();
  let end = -1;
  for (const m of src.matchAll(/[.!?]["'”’)\]*_]*(?=\s|$)/g)) end = (m.index ?? 0) + m[0].length;
  if (end < 0) return "";
  return src.slice(0, end).replace(/(\n+#{1,6} [^\n]*|\n+\*\*[^\n*]+\*\*:?)\s*$/, "").trim();
}
