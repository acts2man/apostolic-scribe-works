// One reference parser for the app and the server: the Study Engine's grounding
// (supabase/functions/_shared/scripture-grounding.ts) reads "John 3:16", "Rom 8:28-39",
// "I John 1:9", "Ps 23" and references inside a sentence. The app uses the same rules
// so a link it draws always points where the server would look.
export { findRef, bookOf, BOOKS, type Ref } from "../../supabase/functions/_shared/scripture-grounding.ts";

/** Every reference in a piece of text, with where it sits (for turning them into links). */
import { findRef as _findRef } from "../../supabase/functions/_shared/scripture-grounding.ts";
const SCAN = /((?:[123]|I{1,3})\s?[A-Z][A-Za-z.]+|[A-Z][A-Za-z.]+(?:\s+of\s+[A-Z][a-z]+)?)\.?\s+\d{1,3}(?:\s*:\s*\d{1,3}(?:\s*[-–—]\s*\d{1,3})?)?/g;
export function refsIn(text: string): { start: number; end: number; label: string }[] {
  const out: { start: number; end: number; label: string }[] = [];
  for (const m of text.matchAll(SCAN)) {
    const r = _findRef(m[0]);
    if (!r || r.from === null) continue; // chapter-only mentions ("Romans 8") read as prose too often
    out.push({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length, label: r.label });
  }
  return out;
}
