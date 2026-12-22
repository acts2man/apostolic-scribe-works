// Bible API service - fetches real verse data from bible-api.com (free, no key needed).
// The King James does not depend on it: when that service is down, slow or rate limiting,
// the chapter comes from the app's own KJV table.
import { supabase } from "@/integrations/supabase/client";

export interface BibleVerse {
  book_id: string;
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface BibleChapterResponse {
  reference: string;
  verses: BibleVerse[];
  translation_id: string;
  translation_name: string;
}

export type TranslationId = "kjv" | "asv" | "web" | "bbe" | "darby" | "ylt" | "bsb";

/**
 * Translations bible-api.com serves without a key.
 *
 * All of these are public domain or free to use, which is why they can be
 * here at all. The ones people ask for most — NKJV, ESV, NASB, NIV — are
 * copyrighted and need a paid licence from their publishers; no free API
 * carries them, so they are not in this list rather than being listed and
 * disabled.
 *
 * KJV stays the default and the translation every generated message quotes.
 * These are for reading alongside it.
 *
 * NOTE: the identifiers come from bible-api.com's own documentation. They
 * could not be checked against the live endpoint from the machine this was
 * written on, because bible-api.com is outside that machine's network
 * allowlist. KJV and ASV were already in use and are known good.
 */
export const TRANSLATIONS: { id: TranslationId; name: string; label: string; note?: string }[] = [
  { id: "kjv", name: "King James Version", label: "KJV" },
  { id: "asv", name: "American Standard Version", label: "ASV", note: "1901 — a close, literal revision of the KJV" },
  { id: "web", name: "World English Bible", label: "WEB", note: "Modern English, public domain" },
  { id: "bsb", name: "Berean Standard Bible", label: "BSB", note: "Modern, free to use" },
  { id: "darby", name: "Darby Translation", label: "DARBY", note: "1890 — very literal" },
  { id: "ylt", name: "Young's Literal Translation", label: "YLT", note: "1862 — word-for-word, tense-strict" },
  { id: "bbe", name: "Bible in Basic English", label: "BBE", note: "Plain English, limited vocabulary" },
];

// Map book names to bible-api.com format
function formatBookForApi(book: string): string {
  return book.replace(/\s+/g, "+");
}

const cache = new Map<string, BibleChapterResponse>();

export async function fetchChapter(
  book: string,
  chapter: number,
  translation: TranslationId = "kjv"
): Promise<BibleChapterResponse> {
  const cacheKey = `${book}-${chapter}-${translation}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey)!;

  const bookFormatted = formatBookForApi(book);
  const url = `https://bible-api.com/${bookFormatted}+${chapter}?translation=${translation}`;

  const load = async (): Promise<BibleChapterResponse> => {
    if (translation !== "kjv") return (await fetchBibleApi(url, `${book} ${chapter}`)).json();
    try {
      const data: BibleChapterResponse = await (await fetchBibleApi(url, `${book} ${chapter}`, 1, 5_000)).json();
      if (!data?.verses?.length) throw new Error("empty chapter");
      return data;
    } catch (outside) {
      const own = await ownKjvChapter(book, chapter);
      if (own) return own;
      throw outside;
    }
  };
  const data = await load();
  cache.set(cacheKey, data);
  return data;
}

/** The chapter from the app's own KJV table, or null when it cannot be read either. */
async function ownKjvChapter(book: string, chapter: number): Promise<BibleChapterResponse | null> {
  const { data, error } = await supabase
    .from("verses").select("verse, text_kjv").eq("book", book).eq("chapter", chapter).order("verse");
  if (error || !data?.length) return null;
  const seen = new Set<number>();
  const verses = (data as { verse: number; text_kjv: string }[])
    .filter((v) => !seen.has(v.verse) && seen.add(v.verse))
    .map((v) => ({ book_id: "", book_name: book, chapter, verse: v.verse, text: v.text_kjv }));
  return { reference: `${book} ${chapter}`, verses, translation_id: "kjv", translation_name: "King James Version" };
}

// bible-api.com and bolls.life are free, unauthenticated, rate-limited services
// and are single points of failure for the reader. A bare fetch() has no timeout, so a hung
// request leaves the UI spinning indefinitely. Every call goes through this:
// one bounded attempt, one retry, and a message a reader can actually act on.
const BIBLE_API_TIMEOUT_MS = 12_000;

async function fetchBibleApi(url: string, describe: string, attempts = 2, timeoutMs = BIBLE_API_TIMEOUT_MS): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);

      if (response.ok) return response;

      // 429 and 5xx are worth one retry; a 404 is not.
      if (response.status === 429 || response.status >= 500) {
        lastError = new Error(
          response.status === 429
            ? `The Bible service is busy right now. Please try ${describe} again in a moment.`
            : `The Bible service is temporarily unavailable. Please try ${describe} again shortly.`,
        );
        if (attempt + 1 < attempts) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        throw lastError;
      }

      throw new Error(`Could not load ${describe}.`);
    } catch (e: any) {
      clearTimeout(timer);
      if (e?.name === "AbortError") {
        lastError = new Error(
          `The Bible service did not respond while loading ${describe}. Please try again.`,
        );
        if (attempt + 1 < attempts) continue;
        throw lastError;
      }
      if (lastError && e === lastError) throw e;
      if (attempt + 1 < attempts && e instanceof TypeError) {
        // Network-level failure; one retry.
        lastError = new Error(`Could not reach the Bible service to load ${describe}.`);
        continue;
      }
      throw e instanceof Error ? e : new Error(`Could not load ${describe}.`);
    }
  }

  throw lastError ?? new Error(`Could not load ${describe}.`);
}

export async function searchBible(
  query: string,
  translation: TranslationId = "kjv"
): Promise<BibleChapterResponse> {
  const url = `https://bible-api.com/${encodeURIComponent(query)}?translation=${translation}`;
  const response = await fetchBibleApi(url, `results for "${query}"`);
  return response.json();
}

// Book number mapping built lazily after BIBLE_BOOKS is defined
let _bookNumMap: Record<number, string> | null = null;
function getBookNumToName(): Record<number, string> {
  if (!_bookNumMap) {
    _bookNumMap = {};
    BIBLE_BOOKS.forEach((b, i) => { _bookNumMap![i + 1] = b.name; });
  }
  return _bookNumMap;
}
export interface BibleSearchResult {
  book_name: string;
  chapter: number;
  verse: number;
  text: string;
}

export async function searchBibleKeyword(
  keyword: string,
  translation: TranslationId = "kjv"
): Promise<BibleSearchResult[]> {
  const tid = translation.toUpperCase();
  const url = `https://bolls.life/search/${tid}/${encodeURIComponent(keyword)}/`;
  // bolls.life is a second unauthenticated third-party service; same treatment.
  const response = await fetchBibleApi(url, `search results for "${keyword}"`);
  const data: { book: number; chapter: number; verse: number; text: string }[] = await response.json();
  return data.slice(0, 30).map(r => ({
    book_name: getBookNumToName()[r.book] || `Book ${r.book}`,
    chapter: r.chapter,
    verse: r.verse,
    // Strip Strong's numbers markup <S>...</S> and <mark>...</mark> and <sup>...</sup>
    text: r.text.replace(/<\/?(?:S|mark|sup)>/gi, "").replace(/<(?:S|sup)[^>]*>[^<]*<\/(?:S|sup)>/gi, ""),
  }));
}

// Complete Bible book list with chapter counts
export interface BibleBook {
  name: string;
  chapters: number;
  testament: "OT" | "NT";
  abbr: string;
}

export const BIBLE_BOOKS: BibleBook[] = [
  // Old Testament
  { name: "Genesis", chapters: 50, testament: "OT", abbr: "Gen" },
  { name: "Exodus", chapters: 40, testament: "OT", abbr: "Exod" },
  { name: "Leviticus", chapters: 27, testament: "OT", abbr: "Lev" },
  { name: "Numbers", chapters: 36, testament: "OT", abbr: "Num" },
  { name: "Deuteronomy", chapters: 34, testament: "OT", abbr: "Deut" },
  { name: "Joshua", chapters: 24, testament: "OT", abbr: "Josh" },
  { name: "Judges", chapters: 21, testament: "OT", abbr: "Judg" },
  { name: "Ruth", chapters: 4, testament: "OT", abbr: "Ruth" },
  { name: "1 Samuel", chapters: 31, testament: "OT", abbr: "1Sam" },
  { name: "2 Samuel", chapters: 24, testament: "OT", abbr: "2Sam" },
  { name: "1 Kings", chapters: 22, testament: "OT", abbr: "1Kgs" },
  { name: "2 Kings", chapters: 25, testament: "OT", abbr: "2Kgs" },
  { name: "1 Chronicles", chapters: 29, testament: "OT", abbr: "1Chr" },
  { name: "2 Chronicles", chapters: 36, testament: "OT", abbr: "2Chr" },
  { name: "Ezra", chapters: 10, testament: "OT", abbr: "Ezra" },
  { name: "Nehemiah", chapters: 13, testament: "OT", abbr: "Neh" },
  { name: "Esther", chapters: 10, testament: "OT", abbr: "Esth" },
  { name: "Job", chapters: 42, testament: "OT", abbr: "Job" },
  { name: "Psalms", chapters: 150, testament: "OT", abbr: "Ps" },
  { name: "Proverbs", chapters: 31, testament: "OT", abbr: "Prov" },
  { name: "Ecclesiastes", chapters: 12, testament: "OT", abbr: "Eccl" },
  { name: "Song of Solomon", chapters: 8, testament: "OT", abbr: "Song" },
  { name: "Isaiah", chapters: 66, testament: "OT", abbr: "Isa" },
  { name: "Jeremiah", chapters: 52, testament: "OT", abbr: "Jer" },
  { name: "Lamentations", chapters: 5, testament: "OT", abbr: "Lam" },
  { name: "Ezekiel", chapters: 48, testament: "OT", abbr: "Ezek" },
  { name: "Daniel", chapters: 12, testament: "OT", abbr: "Dan" },
  { name: "Hosea", chapters: 14, testament: "OT", abbr: "Hos" },
  { name: "Joel", chapters: 3, testament: "OT", abbr: "Joel" },
  { name: "Amos", chapters: 9, testament: "OT", abbr: "Amos" },
  { name: "Obadiah", chapters: 1, testament: "OT", abbr: "Obad" },
  { name: "Jonah", chapters: 4, testament: "OT", abbr: "Jonah" },
  { name: "Micah", chapters: 7, testament: "OT", abbr: "Mic" },
  { name: "Nahum", chapters: 3, testament: "OT", abbr: "Nah" },
  { name: "Habakkuk", chapters: 3, testament: "OT", abbr: "Hab" },
  { name: "Zephaniah", chapters: 3, testament: "OT", abbr: "Zeph" },
  { name: "Haggai", chapters: 2, testament: "OT", abbr: "Hag" },
  { name: "Zechariah", chapters: 14, testament: "OT", abbr: "Zech" },
  { name: "Malachi", chapters: 4, testament: "OT", abbr: "Mal" },
  // New Testament
  { name: "Matthew", chapters: 28, testament: "NT", abbr: "Matt" },
  { name: "Mark", chapters: 16, testament: "NT", abbr: "Mark" },
  { name: "Luke", chapters: 24, testament: "NT", abbr: "Luke" },
  { name: "John", chapters: 21, testament: "NT", abbr: "John" },
  { name: "Acts", chapters: 28, testament: "NT", abbr: "Acts" },
  { name: "Romans", chapters: 16, testament: "NT", abbr: "Rom" },
  { name: "1 Corinthians", chapters: 16, testament: "NT", abbr: "1Cor" },
  { name: "2 Corinthians", chapters: 13, testament: "NT", abbr: "2Cor" },
  { name: "Galatians", chapters: 6, testament: "NT", abbr: "Gal" },
  { name: "Ephesians", chapters: 6, testament: "NT", abbr: "Eph" },
  { name: "Philippians", chapters: 4, testament: "NT", abbr: "Phil" },
  { name: "Colossians", chapters: 4, testament: "NT", abbr: "Col" },
  { name: "1 Thessalonians", chapters: 5, testament: "NT", abbr: "1Thess" },
  { name: "2 Thessalonians", chapters: 3, testament: "NT", abbr: "2Thess" },
  { name: "1 Timothy", chapters: 6, testament: "NT", abbr: "1Tim" },
  { name: "2 Timothy", chapters: 4, testament: "NT", abbr: "2Tim" },
  { name: "Titus", chapters: 3, testament: "NT", abbr: "Titus" },
  { name: "Philemon", chapters: 1, testament: "NT", abbr: "Phlm" },
  { name: "Hebrews", chapters: 13, testament: "NT", abbr: "Heb" },
  { name: "James", chapters: 5, testament: "NT", abbr: "Jas" },
  { name: "1 Peter", chapters: 5, testament: "NT", abbr: "1Pet" },
  { name: "2 Peter", chapters: 3, testament: "NT", abbr: "2Pet" },
  { name: "1 John", chapters: 5, testament: "NT", abbr: "1John" },
  { name: "2 John", chapters: 1, testament: "NT", abbr: "2John" },
  { name: "3 John", chapters: 1, testament: "NT", abbr: "3John" },
  { name: "Jude", chapters: 1, testament: "NT", abbr: "Jude" },
  { name: "Revelation", chapters: 22, testament: "NT", abbr: "Rev" },
];

// Cross-references for key Apostolic verses
export const CROSS_REFERENCES: Record<string, { ref: string; text: string }[]> = {
  "John 3:5": [
    { ref: "Acts 2:38", text: "Repent, and be baptized every one of you in the name of Jesus Christ…" },
    { ref: "Titus 3:5", text: "…by the washing of regeneration, and renewing of the Holy Ghost" },
    { ref: "1 Peter 3:21", text: "…baptism doth also now save us…" },
    { ref: "Mark 16:16", text: "He that believeth and is baptized shall be saved…" },
  ],
  "Acts 2:38": [
    { ref: "John 3:5", text: "Except a man be born of water and of the Spirit…" },
    { ref: "Acts 8:16", text: "…they were baptized in the name of the Lord Jesus" },
    { ref: "Acts 10:48", text: "…commanded them to be baptized in the name of the Lord" },
    { ref: "Acts 19:5", text: "…they were baptized in the name of the Lord Jesus" },
    { ref: "Romans 6:3-4", text: "…baptized into Jesus Christ were baptized into his death" },
  ],
  "Acts 2:4": [
    { ref: "Acts 10:46", text: "For they heard them speak with tongues, and magnify God" },
    { ref: "Acts 19:6", text: "…the Holy Ghost came on them; and they spake with tongues" },
    { ref: "Mark 16:17", text: "…they shall speak with new tongues" },
    { ref: "1 Corinthians 14:2", text: "…he that speaketh in an unknown tongue speaketh…unto God" },
  ],
  "Romans 8:1": [
    { ref: "John 3:18", text: "He that believeth on him is not condemned…" },
    { ref: "Romans 5:1", text: "…being justified by faith, we have peace with God" },
    { ref: "Galatians 5:16", text: "Walk in the Spirit, and ye shall not fulfil the lust of the flesh" },
  ],
  "Genesis 1:1": [
    { ref: "John 1:1", text: "In the beginning was the Word, and the Word was with God…" },
    { ref: "Hebrews 11:3", text: "…the worlds were framed by the word of God" },
    { ref: "Psalms 33:6", text: "By the word of the LORD were the heavens made" },
    { ref: "Colossians 1:16", text: "For by him were all things created…" },
  ],
  "Psalms 23:1": [
    { ref: "John 10:11", text: "I am the good shepherd: the good shepherd giveth his life…" },
    { ref: "Isaiah 40:11", text: "He shall feed his flock like a shepherd" },
    { ref: "Hebrews 13:20", text: "…that great shepherd of the sheep" },
  ],
  "John 3:16": [
    { ref: "Romans 5:8", text: "…while we were yet sinners, Christ died for us" },
    { ref: "1 John 4:9", text: "…God sent his only begotten Son into the world" },
    { ref: "Romans 6:23", text: "…the gift of God is eternal life through Jesus Christ" },
    { ref: "Ephesians 2:8", text: "For by grace are ye saved through faith…" },
  ],
  "Isaiah 53:5": [
    { ref: "1 Peter 2:24", text: "…by whose stripes ye were healed" },
    { ref: "Matthew 8:17", text: "Himself took our infirmities, and bare our sicknesses" },
    { ref: "Romans 4:25", text: "Who was delivered for our offences…" },
  ],
};
