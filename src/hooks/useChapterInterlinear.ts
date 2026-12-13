// Loads interlinear words for an entire chapter. First checks the existing
// `verses` + `words` tables (used by Study Tools), then `interlinear_cache`,
// and finally calls the `generate-interlinear` edge function to create + cache
// the data on demand. This means every book/chapter eventually works.
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";

export interface ChapterInterlinearWord {
  position: number;
  english_word: string | null;
  greek_word: string | null;
  transliteration: string | null;
  strongs_number: string | null;
}

export interface ChapterInterlinearVerse {
  verse: number;
  verseId: string;
  words: ChapterInterlinearWord[];
}

interface UseChapterInterlinearResult {
  versesById: Record<number, ChapterInterlinearVerse>;
  loading: boolean;
  generating: boolean;
  error: string | null;
  hasData: boolean;
}

const OT_BOOKS = new Set([
  "Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth",
  "1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra",
  "Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon",
  "Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos",
  "Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi",
]);

function toIdBook(book: string): string {
  return book.replace(/\s+/g, "");
}

function fromGenerated(
  generated: { verses: Array<{ verse: number; words: Array<{ english: string; original: string; transliteration: string; strongs: string }> }> },
): Record<number, ChapterInterlinearVerse> {
  const out: Record<number, ChapterInterlinearVerse> = {};
  for (const v of generated.verses ?? []) {
    out[v.verse] = {
      verse: v.verse,
      verseId: `generated-${v.verse}`,
      words: (v.words ?? []).map((w, i) => ({
        position: i,
        english_word: w.english ?? null,
        greek_word: w.original ?? null,
        transliteration: w.transliteration ?? null,
        strongs_number: w.strongs ?? null,
      })),
    };
  }
  return out;
}

export function useChapterInterlinear(
  book: string,
  chapter: number,
  enabled: boolean,
  loadedVerses?: Array<{ verse: number; text: string }>,
): UseChapterInterlinearResult {
  const [versesById, setVersesById] = useState<Record<number, ChapterInterlinearVerse>>({});
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflightKey = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) return;
    const key = `${book}|${chapter}`;
    if (inflightKey.current === key) return;
    inflightKey.current = key;

    setLoading(true);
    setGenerating(false);
    setError(null);

    try {
      // 1. Try the rich verses+words tables (Study Tools data)
      const idBook = toIdBook(book);
      const { data: verseRows } = await supabase
        .from("verses")
        .select("id, verse")
        .eq("book", idBook)
        .eq("chapter", chapter)
        .order("verse", { ascending: true });

      let grouped: Record<number, ChapterInterlinearVerse> = {};

      if (verseRows && verseRows.length > 0) {
        const verseIds = verseRows.map((v: any) => v.id as string);
        const { data: wordRows } = await supabase
          .from("words")
          .select("verse_id, position, english_word, greek_word, transliteration, strongs_number")
          .in("verse_id", verseIds)
          .order("position", { ascending: true });

        for (const v of verseRows as any[]) {
          grouped[v.verse as number] = {
            verse: v.verse as number,
            verseId: v.id as string,
            words: [],
          };
        }
        for (const w of (wordRows ?? []) as any[]) {
          const verseRow = (verseRows as any[]).find((v) => v.id === w.verse_id);
          if (!verseRow) continue;
          grouped[verseRow.verse as number]?.words.push({
            position: w.position,
            english_word: w.english_word,
            greek_word: w.greek_word,
            transliteration: w.transliteration,
            strongs_number: w.strongs_number,
          });
        }

        // Only when it covers the whole chapter: the table holds a handful of
        // hand-entered verses (Mark 1:15, Romans 1:16), and taking it for a chapter
        // it only partly covers left every other verse with no original words.
        const coversChapter = Object.values(grouped).length > 0 && Object.values(grouped).every((v) => v.words.length > 0);
        if (coversChapter) {
          setVersesById(grouped);
          return;
        }
      }

      // 2. Check the on-demand cache
      const { data: cached } = await supabase
        .from("interlinear_cache" as any)
        .select("data")
        .eq("book", book)
        .eq("chapter", chapter)
        .maybeSingle();

      if (cached && (cached as any).data) {
        setVersesById(fromGenerated((cached as any).data));
        return;
      }

      // 3. Generate on demand via edge function
      setGenerating(true);

      // Use pre-loaded verses (from BibleReader state) if available; fall back
      // to the public `verses` table for callers that don't supply them.
      let versesToUse: Array<{ verse: number; text: string }> = [];

      if (loadedVerses && loadedVerses.length > 0) {
        versesToUse = loadedVerses
          .filter((v) => typeof v.verse === "number" && typeof v.text === "string" && v.text.trim().length > 0)
          .map((v) => ({ verse: v.verse, text: v.text }));
      }

      if (versesToUse.length === 0) {
        const { data: kjvVerses, error: kjvErr } = await supabase
          .from("verses")
          .select("verse, text_kjv")
          .eq("book", idBook)
          .eq("chapter", chapter)
          .order("verse", { ascending: true });

        if (kjvErr || !kjvVerses || kjvVerses.length === 0) {
          throw new Error(`No verse text available for ${book} ${chapter}`);
        }

        versesToUse = kjvVerses.map((v: any) => ({ verse: v.verse, text: v.text_kjv }));
      }

      console.log(
        "Interlinear using verses:",
        versesToUse.length,
        "source:",
        loadedVerses && loadedVerses.length > 0 ? "BibleReader state" : "Supabase",
      );

      const testament: "OT" | "NT" = OT_BOOKS.has(book) ? "OT" : "NT";

      const { data: gen, error: genErr } = await invokeEdgeFunction<{
        data: { verses: Array<{ verse: number; words: Array<{ english: string; original: string; transliteration: string; strongs: string }> }> };
      }>(
        "generate-interlinear",
        {
          book,
          chapter,
          testament,
          verses: versesToUse,
        },
        180_000,
      );

      if (genErr || !gen?.data) {
        throw new Error(genErr?.message ?? "Failed to generate interlinear");
      }

      setVersesById(fromGenerated(gen.data));
    } catch (e) {
      console.error("useChapterInterlinear error", e);
      setError(e instanceof Error ? e.message : "Failed to load interlinear data");
      setVersesById({});
    } finally {
      setLoading(false);
      setGenerating(false);
      inflightKey.current = null;
    }
  }, [book, chapter, enabled]);

  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);

  const hasData = Object.values(versesById).some((v) => v.words.length > 0);

  return { versesById, loading, generating, error, hasData };
}
