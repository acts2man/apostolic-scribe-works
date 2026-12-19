/**
 * The Bible for the demo: the same KJV text, Strong's tags, lexicon and cross-references the
 * live app reads from Supabase, shipped beside the page as one file per book (built by
 * scripts/demo/export-demo-data.mjs) and loaded only when a screen asks for that book.
 */

export const BOOKS = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];

export interface BookData {
  book: string;
  v: [number, number, string][];
  s: [number, number, [string, string | null][] | null][];
  x: Record<string, string[]>;
}

export const dataUrl = (p: string) => new URL(`demo-data/${p}`, document.baseURI).href;

const books = new Map<number, Promise<BookData>>();

export function bookOrder(book: string): number {
  const i = BOOKS.findIndex((b) => b.toLowerCase() === String(book).trim().toLowerCase());
  return i < 0 ? 999 : i + 1;
}

export function loadBook(book: string | number): Promise<BookData | null> {
  const n = typeof book === "number" ? book : bookOrder(book);
  if (n < 1 || n > 66) return Promise.resolve(null);
  if (!books.has(n)) {
    const p = fetch(dataUrl(`bible/${n}.json`)).then((r) => {
      if (!r.ok) throw new Error(`book ${n}`);
      return r.json() as Promise<BookData>;
    });
    p.catch(() => books.delete(n));
    books.set(n, p);
  }
  return books.get(n)!.catch(() => null);
}

export async function loadAllBooks(): Promise<BookData[]> {
  const all = await Promise.all(BOOKS.map((_, i) => loadBook(i + 1)));
  return all.filter((b): b is BookData => !!b);
}

let lexicon: Promise<Record<string, [string, string]>> | null = null;
export function loadLexicon(): Promise<Record<string, [string, string]>> {
  if (!lexicon) {
    lexicon = fetch(dataUrl("lexicon.json")).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  }
  return lexicon;
}

/** "John 3:16" -> parts. */
export function parseRef(id: string): { book: string; chapter: number; verse: number } | null {
  const m = /^(.+?)\s+(\d+):(\d+)$/.exec(String(id).trim());
  return m ? { book: m[1], chapter: Number(m[2]), verse: Number(m[3]) } : null;
}

export const verseRows = (b: BookData) =>
  b.v.map(([chapter, verse, text_kjv]) => ({ id: `${b.book} ${chapter}:${verse}`, book: b.book, chapter, verse, text_kjv }));

export const strongsRows = (b: BookData) =>
  b.s.map(([chapter, verse, words], i) => ({
    id: i + 1,
    book: b.book,
    chapter,
    verse,
    words: (words ?? []).map(([word, strongs]) => ({ word, strongs })),
  }));

export const crossRefRows = (b: BookData) => {
  const out: { id: string; source_verse: string; target_verse: string }[] = [];
  for (const [key, targets] of Object.entries(b.x)) {
    targets.forEach((t, i) => out.push({ id: `${b.book} ${key}#${i}`, source_verse: `${b.book} ${key}`, target_verse: t }));
  }
  return out;
};

/** The original-language word and definition for a KJV word's Strong's number (compounds split on "+"). */
export function lookupStrongs(lex: Record<string, [string, string]>, sn: string | null) {
  const found = String(sn ?? "").split("+").map((x) => x.trim()).filter(Boolean).map((n) => lex[n]).filter((x) => x && x[0]);
  return { original: found.map((f) => f[0].trim()).join(" "), definition: found.map((f) => (f[1] ?? "").trim()).filter(Boolean).join("; ") };
}
