// Scripture grounding for the Study Engine (2026-12-14).
//
// Before a study is written, look up the real data for what the user typed and
// hand it to the model: the exact KJV text, the Strong's numbers and lexicon
// entries behind its words, the cross-reference index, every verse an original
// word appears in, or the verses where a theme or person is named. After it is
// written, every verse the study quotes is replaced with the exact KJV text.
//
// Everything here only reads public reference tables (verses, kjv_strongs,
// lexicon, cross_references) through the database functions in migrations
// 20261214120000_bible_reader_tools.sql and bible_word_strongs. A failure in any
// lookup returns less grounding, never a failed study.

// deno-lint-ignore no-explicit-any
type Client = any;

export const BOOKS = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth",
  "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah",
  "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah",
  "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum",
  "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi",
  "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians",
  "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy",
  "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John",
  "3 John", "Jude", "Revelation",
];
const NT_START = BOOKS.indexOf("Matthew");

const ALIASES: Record<string, string> = {
  psalm: "Psalms", ps: "Psalms", psa: "Psalms", pss: "Psalms", prov: "Proverbs", pr: "Proverbs",
  song: "Song of Solomon", songofsongs: "Song of Solomon", canticles: "Song of Solomon", sos: "Song of Solomon",
  eccl: "Ecclesiastes", qoh: "Ecclesiastes", jn: "John", jhn: "John", mk: "Mark", mrk: "Mark", lk: "Luke",
  mt: "Matthew", matt: "Matthew", rev: "Revelation", revelations: "Revelation", phil: "Philippians",
  php: "Philippians", phlm: "Philemon", philem: "Philemon", jas: "James", jdg: "Judges", judg: "Judges",
  ezk: "Ezekiel", ezek: "Ezekiel", dt: "Deuteronomy", deut: "Deuteronomy", ex: "Exodus", exod: "Exodus",
  gen: "Genesis", gn: "Genesis", lev: "Leviticus", num: "Numbers", josh: "Joshua", rom: "Romans",
  gal: "Galatians", eph: "Ephesians", col: "Colossians", heb: "Hebrews", tit: "Titus", jude: "Jude",
  zech: "Zechariah", zeph: "Zephaniah", hab: "Habakkuk", mal: "Malachi", obad: "Obadiah", neh: "Nehemiah",
  esth: "Esther", isa: "Isaiah", jer: "Jeremiah", lam: "Lamentations", dan: "Daniel", hos: "Hosea",
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "1 Cor", "I Corinthians", "Psalm", "Jn" → the canonical book name, or null. */
export function bookOf(raw: string): string | null {
  let s = raw.trim().toLowerCase().replace(/\./g, "");
  s = s.replace(/^(first|1st|i)\s+/, "1 ").replace(/^(second|2nd|ii)\s+/, "2 ").replace(/^(third|3rd|iii)\s+/, "3 ");
  const n = norm(s);
  if (!n) return null;
  const exact = BOOKS.find((b) => norm(b) === n);
  if (exact) return exact;
  const num = /^([123])/.exec(n)?.[1] ?? "";
  const rest = num ? n.slice(1) : n;
  if (ALIASES[rest] && (!num || BOOKS.includes(`${num} ${ALIASES[rest]}`))) return num ? `${num} ${ALIASES[rest]}` : ALIASES[rest];
  if (rest.length < 2) return null;
  const hits = BOOKS.filter((b) => {
    const bn = norm(b);
    return num ? bn.startsWith(num) && bn.slice(1).startsWith(rest) : !/^[123]/.test(bn) && bn.startsWith(rest);
  });
  return hits.length === 1 ? hits[0] : null;
}

export interface Ref { book: string; chapter: number; from: number | null; to: number | null; label: string }

const REF_RE = /((?:[123]|i{1,3}|first|second|third)?\s*[A-Za-z][A-Za-z.]*(?:\s+of\s+[A-Za-z]+)?)\.?\s+(\d{1,3})(?:\s*[:.]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?)?/gi;

/** The first Bible reference anywhere in the text ("grace in Ephesians 2:8" → Ephesians 2:8). */
export function findRef(text: string): Ref | null {
  for (const m of String(text ?? "").matchAll(REF_RE)) {
    const book = bookOf(m[1]);
    if (!book) continue;
    const chapter = Number(m[2]);
    const from = m[3] ? Number(m[3]) : null;
    const to = m[4] ? Number(m[4]) : from;
    if (!chapter || (from !== null && to !== null && to < from)) continue;
    const label = from === null ? `${book} ${chapter}` : to !== from ? `${book} ${chapter}:${from}-${to}` : `${book} ${chapter}:${from}`;
    return { book, chapter, from, to, label };
  }
  return null;
}

const clip = (s: unknown, n: number) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

export async function versesOf(db: Client, ref: Ref, cap = 60): Promise<Array<{ verse: number; text: string }>> {
  let q = db.from("verses").select("verse, text_kjv").eq("book", ref.book).eq("chapter", ref.chapter);
  if (ref.from !== null) q = q.gte("verse", ref.from).lte("verse", ref.to ?? ref.from);
  const { data } = await q.order("verse", { ascending: true }).limit(cap);
  return (data ?? []).map((r: { verse: number; text_kjv: string }) => ({ verse: r.verse, text: r.text_kjv }));
}

/** The original words behind a passage: each Strong's number once, with its English renderings here. */
async function wordsOf(db: Client, ref: Ref, verseNums: number[], cap = 36): Promise<string[]> {
  if (!verseNums.length) return [];
  const { data } = await db.from("kjv_strongs").select("verse, words").eq("book", ref.book).eq("chapter", ref.chapter).in("verse", verseNums.slice(0, 30));
  const english = new Map<string, Set<string>>();
  for (const row of (data ?? []) as Array<{ words: Array<{ word: string; strongs: string | null }> }>) {
    for (const w of row.words ?? []) {
      for (const sn of String(w.strongs ?? "").split("+").map((x) => x.trim()).filter(Boolean)) {
        if (!english.has(sn)) english.set(sn, new Set());
        english.get(sn)!.add(String(w.word).replace(/[^\p{L}'’-]/gu, "").toLowerCase());
      }
    }
  }
  // Common function words carry little; keep the content words.
  const skip = new Set(["the", "and", "of", "to", "a", "in", "that", "he", "it", "for", "his", "is", "was", "be", "with", "not", "unto", "them", "they", "i", "him", "but", "shall", "all"]);
  const numbers = [...english.entries()].filter(([, e]) => [...e].some((x) => x && !skip.has(x))).map(([sn]) => sn).slice(0, cap);
  if (!numbers.length) return [];
  const { data: lex } = await db.from("lexicon").select("strongs_number, word, definition").in("strongs_number", numbers);
  const byNum = new Map((lex ?? []).map((l: { strongs_number: string; word: string; definition: string }) => [l.strongs_number, l]));
  return numbers.map((sn) => {
    const l = byNum.get(sn) as { word: string; definition: string } | undefined;
    return `- ${sn} ${l?.word ?? ""} — KJV here: "${[...english.get(sn)!].filter(Boolean).join(", ")}" — ${clip(l?.definition, 110)}`;
  });
}

/** Cross-references for a passage: targets cited most across its verses first, each with its KJV text. */
async function crossRefsOf(db: Client, ref: Ref, verseNums: number[], cap = 24): Promise<Array<{ ref: string; text: string; nt: boolean; n: number }>> {
  const tally = new Map<string, { ref: string; text: string; nt: boolean; n: number; order: number }>();
  for (const v of verseNums.slice(0, 12)) {
    const { data } = await db.rpc("bible_cross_references", { p_ref: `${ref.book} ${ref.chapter}:${v}` });
    for (const r of (data ?? []) as Array<{ ref: string; book: string; text: string }>) {
      const prev = tally.get(r.ref);
      if (prev) prev.n += 1;
      else tally.set(r.ref, { ref: r.ref, text: r.text, nt: BOOKS.indexOf(r.book) >= NT_START, n: 1, order: tally.size });
    }
  }
  return [...tally.values()].sort((a, b) => b.n - a.n || a.order - b.order).slice(0, cap);
}

async function search(db: Client, term: string, cap: number): Promise<{ total: number; rows: string[] }> {
  const { data } = await db.rpc("bible_search", { p_query: term, p_limit: cap });
  const rows = (data ?? []) as Array<{ book: string; chapter: number; verse: number; text: string; total: number }>;
  return { total: Number(rows[0]?.total ?? 0), rows: rows.map((r) => `- ${r.book} ${r.chapter}:${r.verse} — ${clip(r.text, 170)}`) };
}

/** Pick the word a word study is about: a Strong's number, or the first real word ("grace in Ephesians 2:8" → grace). */
function wordOf(input: string): { strongs: string | null; english: string | null } {
  const sn = /\b([GH])\s?0*(\d{1,4})\b/i.exec(input);
  if (sn) return { strongs: `${sn[1].toUpperCase()}${Number(sn[2])}`, english: null };
  const head = input.split(/\s+(?:in|from|at)\s+/i)[0].replace(/["“”'‘’]/g, " ").trim();
  const w = head.split(/\s+/).find((x) => /^[A-Za-z]{2,}$/.test(x));
  return { strongs: null, english: w ?? null };
}

async function concordanceOf(db: Client, strongs: string, cap: number) {
  const { data } = await db.rpc("bible_concordance", { p_strongs: strongs, p_limit: 2000 });
  const rows = (data ?? []) as Array<{ book: string; chapter: number; verse: number; words: Array<{ word: string; strongs: string | null }>; total: number }>;
  const renders = new Map<string, number>();
  const byBook = new Map<string, number>();
  const lines: string[] = [];
  const step = rows.length > cap ? rows.length / cap : 1;
  rows.forEach((r, i) => {
    const hit = (r.words ?? []).filter((w) => String(w.strongs ?? "").toUpperCase().split("+").map((x) => x.trim()).includes(strongs));
    for (const w of hit) { const k = w.word.replace(/[^\p{L}'’-]/gu, "").toLowerCase(); if (k) renders.set(k, (renders.get(k) ?? 0) + 1); }
    byBook.set(r.book, (byBook.get(r.book) ?? 0) + 1);
    if (Math.floor(i / step) !== Math.floor((i - 1) / step) || i === 0) {
      const text = (r.words ?? []).map((w) => w.word).join(" ");
      const marked = hit.reduce((t, w) => t.replace(new RegExp(`(?<![\\p{L}])${w.word.replace(/[^\p{L}'’-]/gu, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u"), (m) => m.toUpperCase()), text);
      lines.push(`- ${r.book} ${r.chapter}:${r.verse} — ${clip(marked, 190)}`);
    }
  });
  return {
    total: Number(rows[0]?.total ?? rows.length),
    renders: [...renders.entries()].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(", "),
    books: [...byBook.entries()].map(([b, n]) => `${b} ${n}`).join(", "),
    lines,
  };
}

export const GROUNDING_RULES = `Build the study on this data:
- Quote Scripture exactly as given here (KJV). Do not paraphrase a verse and present it as a quotation.
- Original-language words, Strong's numbers and definitions must come from this data. Do not invent a Strong's number or a meaning.
- Prefer these cross-references. Any other reference you cite must be a real KJV verse that says what you claim.`;

/**
 * The grounding block for a study, or "" when nothing could be looked up.
 * Kept under ~14,000 characters so six calls stay affordable.
 */
export async function groundStudy(db: Client, input: string, mode: string): Promise<string> {
  const parts: string[] = [];
  try {
    const ref = findRef(input);

    if (mode === "word" || mode === "word_journey") {
      const w = wordOf(input);
      let strongs = w.strongs;
      if (!strongs && w.english) {
        const { data } = await db.rpc("bible_word_strongs", { p_word: w.english, p_limit: 4 });
        const cands = (data ?? []) as Array<{ strongs: string; uses: number; original: string; definition: string }>;
        if (cands.length) {
          strongs = cands[0].strongs;
          parts.push(`The English word "${w.english}" translates these original words in the KJV (uses):\n` +
            cands.map((c) => `- ${c.strongs} ${c.original ?? ""} (${c.uses}) — ${clip(c.definition, 120)}`).join("\n"));
        }
      }
      if (strongs) {
        const { data: lex } = await db.from("lexicon").select("word, definition, extended_definition").eq("strongs_number", strongs).limit(1);
        const l = (lex ?? [])[0] as { word: string; definition: string; extended_definition: string } | undefined;
        const c = await concordanceOf(db, strongs, mode === "word_journey" ? 110 : 40);
        parts.push(`THE WORD: ${strongs} ${l?.word ?? ""}\nLexicon: ${clip(l?.extended_definition || l?.definition, 500)}\n` +
          `It stands behind the English in ${c.total} KJV verses. Rendered as: ${c.renders}.\nBy book: ${c.books}.\n` +
          `${c.lines.length < c.total ? `A spread of ${c.lines.length} of those verses, in Bible order` : "Every one of those verses, in Bible order"} (the English word it stands behind is in CAPITALS):\n${c.lines.join("\n")}`);
      }
    }

    if (ref && mode !== "theme" && mode !== "character" && mode !== "word_journey") {
      const verses = await versesOf(db, ref);
      if (verses.length) {
        const nums = verses.map((v) => v.verse);
        parts.push(`THE TEXT — ${ref.label} (KJV):\n` + verses.map((v) => `${v.verse} ${v.text}`).join("\n"));
        const words = await wordsOf(db, ref, nums);
        if (words.length) parts.push(`THE ORIGINAL WORDS behind ${ref.label} (Strong's number, lexicon spelling, the KJV words here, short definition):\n${words.join("\n")}`);
        const refs = await crossRefsOf(db, ref, nums, mode === "type_shadow" ? 30 : 24);
        if (refs.length) {
          const fmt = (r: { ref: string; text: string; n: number }) => `- ${r.ref}${r.n > 1 ? ` (linked from ${r.n} verses)` : ""} — ${clip(r.text, 200)}`;
          if (mode === "type_shadow") {
            const nt = refs.filter((r) => r.nt), ot = refs.filter((r) => !r.nt);
            if (nt.length) parts.push(`NEW TESTAMENT cross-references (where the picture is fulfilled):\n${nt.map(fmt).join("\n")}`);
            if (ot.length) parts.push(`OLD TESTAMENT cross-references:\n${ot.map(fmt).join("\n")}`);
          } else {
            parts.push(`CROSS-REFERENCES (from the cross-reference index; most-linked first):\n${refs.map(fmt).join("\n")}`);
          }
        }
      }
    }

    if (!ref && (mode === "theme" || mode === "character" || mode === "type_shadow")) {
      const term = String(input).replace(/["“”]/g, "").trim();
      let s = await search(db, term, 50);
      if (s.total < 5 && term.includes(" ")) {
        const longest = term.split(/\s+/).sort((a, b) => b.length - a.length)[0];
        if (longest && longest.length > 3) s = await search(db, longest, 50);
      }
      if (s.total) parts.push(`VERSES THAT NAME "${term}" (KJV, ${s.total} in all${s.total > s.rows.length ? `, the first ${s.rows.length} in Bible order` : ""}):\n${s.rows.join("\n")}`);
    }
  } catch (_e) {
    // Grounding is additive: whatever was gathered is used, and a study never fails over it.
  }
  if (!parts.length) return "";
  let block = `VERIFIED SCRIPTURE DATA — looked up in the MinistryOS database for this study.\n${GROUNDING_RULES}\n\n${parts.join("\n\n")}`;
  if (block.length > 14000) block = `${block.slice(0, 13990)}\n…`;
  return block;
}

/**
 * Replace the text of every verse a study quotes with the exact KJV, in the HTML the
 * cross-reference and chain tabs return:
 *   <h3 class='verse'>Ref</h3><p class='text'>…</p>  and  <h4>Ref</h4><p class='text'>…</p>
 * A reference that cannot be read or found is left exactly as written.
 */
export async function correctQuotedVerses(db: Client, html: string): Promise<{ html: string; fixed: number }> {
  const re = /(<h[34][^>]*>)([^<]{3,60})(<\/h[34]>\s*<p class=['"]text['"][^>]*>)([\s\S]*?)(<\/p>)/g;
  const found: Array<{ whole: string; open: string; refText: string; mid: string; close: string }> = [];
  for (const m of html.matchAll(re)) found.push({ whole: m[0], open: m[1], refText: m[2], mid: m[3], close: m[5] });
  let fixed = 0;
  let out = html;
  for (const f of found.slice(0, 80)) {
    const ref = findRef(f.refText);
    if (!ref || ref.from === null || (ref.to ?? ref.from) - ref.from > 5) continue;
    try {
      const vs = await versesOf(db, ref, 6);
      if (!vs.length) continue;
      const exact = vs.map((v) => v.text).join(" ").replace(/&/g, "&amp;").replace(/</g, "&lt;");
      out = out.replace(f.whole, `${f.open}${f.refText}${f.mid}${exact}${f.close}`);
      fixed += 1;
    } catch (_e) { /* leave it as written */ }
  }
  return { html: out, fixed };
}
