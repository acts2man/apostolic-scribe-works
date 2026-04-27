// Loads interlinear words for an entire chapter from the same `verses` + `words`
// tables that Study Tools uses. Returns a per-verse map of word data.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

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
  error: string | null;
  hasData: boolean;
}

// Convert "1 Samuel" → "1Samuel" so it matches the verses.id format used by
// Study Tools (e.g. "Romans_1_16").
function toIdBook(book: string): string {
  return book.replace(/\s+/g, "");
}

export function useChapterInterlinear(
  book: string,
  chapter: number,
  enabled: boolean,
): UseChapterInterlinearResult {
  const [versesById, setVersesById] = useState<Record<number, ChapterInterlinearVerse>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch all verses for this chapter
      const idBook = toIdBook(book);
      const { data: verseRows, error: verseErr } = await supabase
        .from("verses")
        .select("id, verse")
        .eq("book", idBook)
        .eq("chapter", chapter)
        .order("verse", { ascending: true });

      if (verseErr) throw verseErr;
      if (!verseRows || verseRows.length === 0) {
        setVersesById({});
        return;
      }

      const verseIds = verseRows.map((v: any) => v.id as string);

      // 2. Fetch all words for those verses
      const { data: wordRows, error: wordErr } = await supabase
        .from("words")
        .select("verse_id, position, english_word, greek_word, transliteration, strongs_number")
        .in("verse_id", verseIds)
        .order("position", { ascending: true });

      if (wordErr) throw wordErr;

      // 3. Group words per verse
      const grouped: Record<number, ChapterInterlinearVerse> = {};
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

      setVersesById(grouped);
    } catch (e) {
      console.error("useChapterInterlinear error", e);
      setError(e instanceof Error ? e.message : "Failed to load interlinear data");
      setVersesById({});
    } finally {
      setLoading(false);
    }
  }, [book, chapter, enabled]);

  useEffect(() => {
    if (enabled) {
      load();
    }
  }, [enabled, load]);

  const hasData = Object.values(versesById).some((v) => v.words.length > 0);

  return { versesById, loading, error, hasData };
}
