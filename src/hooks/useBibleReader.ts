import { displayError } from "@/lib/edgeFunctionError";
import { useState, useEffect, useCallback } from "react";
import {
  fetchChapter,
  searchBible,
  type BibleVerse,
  type BibleChapterResponse,
  type TranslationId,
} from "@/services/bibleApi";

export function useBibleReader(
  initialBook = "John",
  initialChapter = 3,
  initialTranslation: TranslationId = "kjv"
) {
  const [book, setBook] = useState(initialBook);
  const [chapter, setChapter] = useState(initialChapter);
  const [translation, setTranslation] = useState<TranslationId>(initialTranslation);
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Compare mode
  const [compareTranslation, setCompareTranslation] = useState<TranslationId>("asv");
  const [compareVerses, setCompareVerses] = useState<BibleVerse[]>([]);
  const [isCompareLoading, setIsCompareLoading] = useState(false);

  const loadChapter = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchChapter(book, chapter, translation);
      setVerses(data.verses);
    } catch (err: any) {
      setError(displayError(err, "Could not load this chapter."));
      setVerses([]);
    } finally {
      setIsLoading(false);
    }
  }, [book, chapter, translation]);

  const loadCompare = useCallback(async () => {
    setIsCompareLoading(true);
    try {
      const data = await fetchChapter(book, chapter, compareTranslation);
      setCompareVerses(data.verses);
    } catch {
      setCompareVerses([]);
    } finally {
      setIsCompareLoading(false);
    }
  }, [book, chapter, compareTranslation]);

  useEffect(() => {
    loadChapter();
  }, [loadChapter]);

  const navigateChapter = (dir: "prev" | "next", maxChapters: number) => {
    if (dir === "prev" && chapter > 1) setChapter(c => c - 1);
    if (dir === "next" && chapter < maxChapters) setChapter(c => c + 1);
  };

  const goToBook = (newBook: string) => {
    setBook(newBook);
    setChapter(1);
  };

  return {
    book, chapter, translation, verses, isLoading, error,
    // Lets the reader retry just this chapter. Without it the only retry
    // available was a full window reload, which discards unsaved work.
    reloadChapter: loadChapter,
    setBook: goToBook, setChapter, setTranslation,
    navigateChapter,
    compareTranslation, setCompareTranslation,
    compareVerses, isCompareLoading, loadCompare,
  };
}
