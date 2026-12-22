import { displayError } from "@/lib/edgeFunctionError";
import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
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

  // Turning pages quickly starts several loads; only the newest may fill the page, or a slow
  // earlier chapter would land under a later chapter's heading.
  const newestLoad = useRef(0);
  const newestCompare = useRef(0);

  const loadChapter = useCallback(async () => {
    const mine = ++newestLoad.current;
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchChapter(book, chapter, translation);
      if (mine === newestLoad.current) setVerses(data.verses);
    } catch (err: any) {
      if (mine !== newestLoad.current) return;
      setError(displayError(err, "Could not load this chapter."));
      setVerses([]);
    } finally {
      if (mine === newestLoad.current) setIsLoading(false);
    }
  }, [book, chapter, translation]);

  const loadCompare = useCallback(async () => {
    const mine = ++newestCompare.current;
    setIsCompareLoading(true);
    try {
      const data = await fetchChapter(book, chapter, compareTranslation);
      if (mine === newestCompare.current) setCompareVerses(data.verses);
    } catch (err) {
      if (mine !== newestCompare.current) return;
      setCompareVerses([]);
      toast.error(displayError(err, "The second translation could not be loaded. Please try again."));
    } finally {
      if (mine === newestCompare.current) setIsCompareLoading(false);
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
