/**
 * Red letters — the words of Jesus in the King James text.
 *
 * Where it comes from: src/data/redLetter.json was built from the public-domain
 * KJV in seven1m/open-bibles (eng-kjv.osis.xml, eBible's KJV), which marks the
 * words of Jesus with <q who="Jesus">. bible-api.com, which serves the Reader's
 * KJV, is built from that same file, so the words line up.
 *
 * Shape: book → chapter → verse → [wordCount, checksum, start, end, start, end…],
 * where each start/end pair is a run of red words (end exclusive), counted over
 * the verse's words as `words()` below splits them.
 *
 * A verse is coloured only when the words on screen are the very words the table
 * was built from (same count, same checksum). Anything else — another
 * translation, a text that differs — stays in ordinary ink. Nothing is guessed.
 */
type Entry = number[];
type Table = Record<string, Record<string, Record<string, Entry>>>;

let table: Table | null = null;
let loading: Promise<Table> | null = null;

/** Loads the table once, on first use (about 42 KB, kept out of the main bundle). */
export function loadRedLetter(): Promise<Table> {
  if (table) return Promise.resolve(table);
  loading ??= import("@/data/redLetter.json").then((m) => (table = (m.default ?? m) as Table));
  return loading;
}

/** The chapter's entries, or null when the book has none (the Old Testament, most epistles). */
export function chapterEntries(t: Table | null, book: string, chapter: number): Record<string, Entry> | null {
  return t?.[book]?.[String(chapter)] ?? null;
}

// The same split and checksum the table was built with (scripts/build-red-letter.py).
const WORD = /[a-z]+(?:['’][a-z]+)*/g;
const norm = (w: string) => w.replace(/['’]/g, "");

function checksum(ws: string[]): number {
  let n = 0;
  ws.forEach((w, i) => { for (const c of w) n += c.charCodeAt(0) * ((i % 7) + 1); });
  return n % 99991;
}

function flagsFor(entry: Entry, count: number): boolean[] {
  const flags = new Array<boolean>(count).fill(false);
  for (let k = 2; k + 1 < entry.length; k += 2) for (let i = entry[k]; i < entry[k + 1] && i < count; i++) flags[i] = true;
  return flags;
}

export type Segment = { text: string; red: boolean };

/**
 * Splits a verse into plain and red runs. Returns null when the verse has no red
 * words or the text does not match the table. A red run reaches from its first
 * red word to the punctuation right after its last one.
 */
export function redSegments(text: string, entry: Entry | undefined): Segment[] | null {
  if (!entry) return null;
  const lower = text.toLowerCase();
  const spans: { s: number; e: number; w: string }[] = [];
  for (const m of lower.matchAll(WORD)) spans.push({ s: m.index!, e: m.index! + m[0].length, w: norm(m[0]) });
  if (spans.length !== entry[0] || checksum(spans.map((x) => x.w)) !== entry[1]) return null;
  const flags = flagsFor(entry, spans.length);

  const out: Segment[] = [];
  let at = 0;
  let i = 0;
  while (i < spans.length) {
    if (!flags[i]) { i++; continue; }
    let j = i;
    while (j + 1 < spans.length && flags[j + 1]) j++;
    const start = spans[i].s;
    let end = spans[j].e;
    while (end < text.length && !/\s/.test(text[end]) && (j + 1 >= spans.length || end < spans[j + 1].s)) end++;
    if (start > at) out.push({ text: text.slice(at, start), red: false });
    out.push({ text: text.slice(start, end), red: true });
    at = end;
    i = j + 1;
  }
  if (at < text.length) out.push({ text: text.slice(at), red: false });
  return out;
}

/**
 * For the word-by-word (Greek/Hebrew) view: one flag per English token, or null
 * when the tokens do not reproduce the table's words. A token is red when its
 * first word is.
 */
export function redTokenFlags(tokens: string[], entry: Entry | undefined): boolean[] | null {
  if (!entry) return null;
  const perToken = tokens.map((t) => (t.toLowerCase().match(WORD) ?? []).map(norm));
  const all = perToken.flat();
  if (all.length !== entry[0] || checksum(all) !== entry[1]) return null;
  const flags = flagsFor(entry, all.length);
  let k = 0;
  return perToken.map((ws) => { const red = ws.length > 0 && flags[k]; k += ws.length; return red; });
}
