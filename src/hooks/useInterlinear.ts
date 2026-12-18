// Hook: load a verse and its interlinear words from the database, with Bible API fallback.
import { useCallback, useEffect, useState } from "react";
import { concordance } from "@/services/bibleTools";
import { supabase } from "@/integrations/supabase/client";
import { searchBible } from "@/services/bibleApi";
import { displayError } from "@/lib/edgeFunctionError";

export interface InterlinearWord {
  position: number;
  english_word: string | null;
  greek_word: string | null;
  transliteration: string | null;
  strongs_number: string | null;
}

export interface VerseRecord {
  id: string;
  book: string;
  chapter: number;
  verse: number;
  text_kjv: string;
}

export interface LexiconEntry {
  strongs_number: string;
  word: string | null;
  definition: string | null;
  extended_definition: string | null;
}

export interface RelatedVerseRow {
  verse_id: string;
  english_word: string | null;
  text?: string | null;
}

export interface InterlinearData {
  verse: VerseRecord;
  words: InterlinearWord[];
  isFromDatabase: boolean; // false when fetched from Bible API fallback
}

// Parse "Romans 1:16" or "Romans_1_16" → { book, chapter, verse, id }
export function parseReference(input: string): { book: string; chapter: number; verse: number; id: string } | null {
  const cleaned = input.trim();
  // Underscore form
  const u = cleaned.match(/^([1-3]?\s*[A-Za-z]+)_(\d+)_(\d+)$/);
  if (u) {
    const book = u[1].replace(/\s+/g, "");
    return { book, chapter: parseInt(u[2], 10), verse: parseInt(u[3], 10), id: `${book}_${u[2]}_${u[3]}` };
  }
  // Standard form "Book C:V"
  const m = cleaned.match(/^([1-3]?\s*[A-Za-z]+)\s+(\d+):(\d+)$/);
  if (m) {
    const book = m[1].trim().replace(/\s+/g, " ");
    const idBook = book.replace(/\s+/g, "");
    return { book, chapter: parseInt(m[2], 10), verse: parseInt(m[3], 10), id: `${idBook}_${m[2]}_${m[3]}` };
  }
  return null;
}

export function formatReference(verse: VerseRecord): string {
  return `${verse.book} ${verse.chapter}:${verse.verse}`;
}

export function useInterlinear(initialReference: string) {
  const [data, setData] = useState<InterlinearData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadVerse = useCallback(async (reference: string) => {
    const parsed = parseReference(reference);
    if (!parsed) {
      setError("Could not parse reference. Use a format like 'Romans 1:16'.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // 1. Try DB
      const { data: verseRow, error: verseErr } = await supabase
        .from("verses")
        .select("*")
        .eq("id", parsed.id)
        .maybeSingle();

      if (verseErr) throw verseErr;

      if (verseRow) {
        // Read word/Strong's data from kjv_strongs (populated by import-strongs-data).
        // The words table is kept for future use but is not populated.
        const { data: strongsRow } = await supabase
          .from("kjv_strongs")
          .select("words")
          .eq("book", parsed.book)
          .eq("chapter", parsed.chapter)
          .eq("verse", parsed.verse)
          .maybeSingle();

        const rawWords = (strongsRow?.words ?? []) as Array<{ word: string; strongs: string | null }>;
        const wordRows: InterlinearWord[] = rawWords.map((w, i) => ({
          position: i + 1,
          english_word: w.word,
          greek_word: null,
          transliteration: null,
          strongs_number: w.strongs ?? null,
        }));

        setData({
          verse: verseRow as VerseRecord,
          words: wordRows,
          isFromDatabase: true,
        });
        return;
      }

      // 2. Fallback to Bible API
      const apiResp = await searchBible(`${parsed.book} ${parsed.chapter}:${parsed.verse}`, "kjv");
      const v = apiResp.verses?.[0];
      if (!v) throw new Error("Verse not found in database or Bible API.");

      const fallbackVerse: VerseRecord = {
        id: parsed.id,
        book: parsed.book,
        chapter: parsed.chapter,
        verse: parsed.verse,
        text_kjv: v.text.trim(),
      };

      // Build a lightweight word strip from the verse text (no Strong's data)
      const fallbackWords: InterlinearWord[] = v.text
        .replace(/[\n\r]+/g, " ")
        .split(/\s+/)
        .filter(Boolean)
        .map((w, i) => ({
          position: i + 1,
          english_word: w.replace(/[.,;:!?"']/g, ""),
          greek_word: null,
          transliteration: null,
          strongs_number: null,
        }));

      setData({ verse: fallbackVerse, words: fallbackWords, isFromDatabase: false });
    } catch (e) {
      console.error("loadVerse error", e);
      setError(displayError(e, "Could not load this verse."));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVerse(initialReference);
  }, [initialReference, loadVerse]);

  return { data, loading, error, loadVerse };
}

// Lookup a Strong's number in lexicon
export async function fetchLexicon(strongs: string): Promise<LexiconEntry | null> {
  const { data, error } = await supabase
    .from("lexicon")
    .select("*")
    .eq("strongs_number", strongs)
    .maybeSingle();
  if (error) {
    console.error("fetchLexicon error", error);
    return null;
  }
  return (data as LexiconEntry) ?? null;
}

// Find verses where this Strong's number appears, from the full concordance (kjv_strongs).
// It used to read the `words` table, which holds two hand-entered verses and has no link to
// `verses`, so every lookup failed with PGRST200 and the related list was always empty.
export async function fetchRelatedVerses(strongs: string, excludeVerseId?: string): Promise<RelatedVerseRow[]> {
  try {
    const { rows } = await concordance(strongs, 50);
    const exclude = excludeVerseId ? excludeVerseId.replace(/_/g, " ").replace(/ (\d+) (\d+)$/, " $1:$2") : null;
    return rows
      .map((r) => ({ verse_id: `${r.book} ${r.chapter}:${r.verse}`, english_word: r.matched[0] ?? null, text: r.text }))
      .filter((r) => r.verse_id !== exclude);
  } catch (error) {
    console.error("fetchRelatedVerses error", error);
    return [];
  }
}

// Cross references for current verse
export async function fetchCrossReferences(verseId: string): Promise<{ target_verse: string; text?: string }[]> {
  const { data, error } = await supabase
    .from("cross_references")
    .select("target_verse")
    .eq("source_verse", verseId);
  if (error) {
    console.error("fetchCrossReferences error", error);
    return [];
  }
  const targets = Array.from(new Set((data ?? []).map((r: any) => r.target_verse as string)));
  if (targets.length === 0) return [];

  // Hydrate with verse text
  const { data: verses } = await supabase
    .from("verses")
    .select("id, text_kjv")
    .in("id", targets);
  const textMap = new Map<string, string>();
  (verses ?? []).forEach((v: any) => textMap.set(v.id, v.text_kjv));
  return targets.map(t => ({ target_verse: t, text: textMap.get(t) }));
}
