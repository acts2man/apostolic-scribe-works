import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { exportStudyToPdf, type StudyExportSection, type ExportBlock } from "@/lib/exportStudyPdf";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import {
  useInterlinear,
  fetchLexicon,
  fetchRelatedVerses,
  fetchCrossReferences,
  formatReference,
  type InterlinearWord,
  type LexiconEntry,
  type RelatedVerseRow,
} from "@/hooks/useInterlinear";
import { niceRef } from "@/components/reference/shared";
import type {
  DoctrinalPayload, TopicalChainsPayload, WordChainPayload,
  DoctrineTimelinePayload, TranslationComparePayload, PerspectivesPayload,
  DoctrineTimelineEntry,
} from "@/components/reference/types";

/**
 * Everything the Verse Reference desk needs for one verse: the interlinear
 * data, the six analyses, the cross references, and the PDF export.
 *
 * Lifted out of pages/StudyTools.tsx (P2b) so the desk is not welded to its own
 * page — see docs/STUDY-FOLD-IN-PLAN.md. The bodies below are the page's,
 * moved rather than rewritten.
 *
 * What stayed behind, because it belongs to a page rather than to a verse: the
 * search box, which tab is open, and whether the word sheet is showing. The two
 * callbacks are the only places the old code reached across that line — the
 * auto-select effect switched tabs when a passage has no interlinear data, and
 * selecting a word opened the detail sheet.
 */
export const DEFAULT_REFERENCE = "Romans 1:16";
const DEFAULT_STRONGS = "G2098"; // gospel

interface Options {
  /** Fired once when the loaded passage has no interlinear data. */
  onNoInterlinear?: () => void;
  /** Fired when a word is selected and the detail sheet should open. */
  onWordOpened?: () => void;
  /** Whether the member's plan includes the written analyses (Believer and Minister). */
  ai?: boolean;
}

export function useVerseReference(initialRef: string, opts: Options = {}) {
  const { onNoInterlinear, onWordOpened } = opts;
  const aiEnabled = opts.ai !== false;
  const { user } = useAuth();
  const [activeReference, setActiveReference] = useState(initialRef);
  const { data, loading, error, loadVerse } = useInterlinear(initialRef);

  const [selectedWord, setSelectedWord] = useState<InterlinearWord | null>(null);
  const [lexicon, setLexicon] = useState<LexiconEntry | null>(null);
  const [relatedVerses, setRelatedVerses] = useState<RelatedVerseRow[]>([]);
  const [crossRefs, setCrossRefs] = useState<{ target_verse: string; text?: string }[]>([]);

  // Doctrinal tab
  const [doctrinal, setDoctrinal] = useState<DoctrinalPayload | null>(null);
  const [doctrinalLoading, setDoctrinalLoading] = useState(false);
  const [doctrinalError, setDoctrinalError] = useState<string | null>(null);

  // Topical chains tab
  const [topical, setTopical] = useState<TopicalChainsPayload | null>(null);
  const [topicalLoading, setTopicalLoading] = useState(false);
  const [topicalError, setTopicalError] = useState<string | null>(null);

  // Word chain tab
  const [wordChain, setWordChain] = useState<WordChainPayload | null>(null);
  const [wordChainLoading, setWordChainLoading] = useState(false);
  const [wordChainError, setWordChainError] = useState<string | null>(null);

  // Doctrine timeline tab
  const [doctrine, setDoctrine] = useState<DoctrineTimelinePayload | null>(null);
  const [doctrineLoading, setDoctrineLoading] = useState(false);
  const [doctrineError, setDoctrineError] = useState<string | null>(null);

  // Translations tab
  const [translations, setTranslations] = useState<TranslationComparePayload | null>(null);
  const [translationsLoading, setTranslationsLoading] = useState(false);
  const [translationsError, setTranslationsError] = useState<string | null>(null);

  // Perspectives tab
  const [perspectives, setPerspectives] = useState<PerspectivesPayload | null>(null);
  const [perspectivesLoading, setPerspectivesLoading] = useState(false);
  const [perspectivesError, setPerspectivesError] = useState<string | null>(null);

  // PDF export
  const [exporting, setExporting] = useState(false);


  const aiReqIdRef = useRef(0);
  const didAutoSelectRef = useRef(false);

  const resetAiState = () => {
    setDoctrinal(null);
    setDoctrinalError(null);
    setTopical(null);
    setTopicalError(null);
    setWordChain(null);
    setWordChainError(null);
    setDoctrine(null);
    setDoctrineError(null);
    setTranslations(null);
    setTranslationsError(null);
    setPerspectives(null);
    setPerspectivesError(null);
  };

  // The six written analyses are fetched one at a time, when their tab is opened.
  // Each is an AI call that costs the member a credit, so opening a verse or tapping
  // a word must not run all six. fetchAllAi now only records what to analyse; the
  // desk calls ensurePanel(tab) for the tab that is showing.
  type AiPanel = "commentary" | "topical" | "word_chain" | "doctrine" | "translations" | "perspectives";
  const aiCtxRef = useRef<{ verse: { id: string; ref: string; text: string }; word: InterlinearWord | null; lex: LexiconEntry | null; related: RelatedVerseRow[]; xrefs: { target_verse: string }[] } | null>(null);
  const aiStartedRef = useRef<Set<AiPanel>>(new Set());
  const [aiContextVersion, setAiContextVersion] = useState(0);

  const fetchAllAi = useCallback((
    verse: { id: string; ref: string; text: string },
    word: InterlinearWord | null,
    lex: LexiconEntry | null,
    related: RelatedVerseRow[],
    xrefs: { target_verse: string }[],
  ) => {
    ++aiReqIdRef.current;
    aiCtxRef.current = { verse, word, lex, related, xrefs };
    aiStartedRef.current = new Set();
    resetAiState();
    setAiContextVersion((v) => v + 1);
  }, []);

  const ensurePanel = useCallback(async (panel: string) => {
    const ctx = aiCtxRef.current;
    if (!ctx || !aiEnabled) return;
    const key = panel as AiPanel;
    const { verse, word, lex, related, xrefs } = ctx;
    const wordPayload = word ? {
      english: word.english_word ?? "",
      greek: word.greek_word ?? undefined,
      transliteration: word.transliteration ?? undefined,
      strongs_number: word.strongs_number ?? undefined,
      definition: lex?.definition ?? undefined,
      extended_definition: lex?.extended_definition ?? undefined,
    } : undefined;
    const base = { verse_reference: verse.ref, verse_text: verse.text, selected_word: wordPayload };
    const SPECS = {
      commentary: { fn: "doctrinal-insight", body: { ...base, related_verses: related.slice(0, 6).map(r => ({ verse_id: r.verse_id, text: r.text ?? undefined })), cross_references: xrefs.slice(0, 12).map(x => x.target_verse) }, fail: "Failed to load doctrinal study", set: setDoctrinal, setErr: setDoctrinalError, setLoading: setDoctrinalLoading },
      topical: { fn: "topical-chains", body: base, fail: "Failed to load topical chains", set: setTopical, setErr: setTopicalError, setLoading: setTopicalLoading },
      word_chain: { fn: "word-chain", body: { ...base, related_verses: related.slice(0, 12).map(r => ({ verse_id: r.verse_id, text: r.text ?? undefined })), total_occurrences: related.length || undefined }, fail: "Failed to load word chain", set: setWordChain, setErr: setWordChainError, setLoading: setWordChainLoading },
      doctrine: { fn: "doctrine-timeline", body: base, fail: "Failed to load doctrine timeline", set: setDoctrine, setErr: setDoctrineError, setLoading: setDoctrineLoading },
      translations: { fn: "translation-compare", body: base, fail: "Failed to load translations", set: setTranslations, setErr: setTranslationsError, setLoading: setTranslationsLoading },
      perspectives: { fn: "interpretive-perspectives", body: base, fail: "Failed to load perspectives", set: setPerspectives, setErr: setPerspectivesError, setLoading: setPerspectivesLoading },
    } as const;
    const s = (SPECS as Record<string, (typeof SPECS)[AiPanel]>)[key];
    if (!s || aiStartedRef.current.has(key)) return;
    aiStartedRef.current.add(key);
    const reqId = aiReqIdRef.current;
    s.setLoading(true); s.setErr(null);
    try {
      const { data: resp, error: invokeErr } = await invokeEdgeFunction(s.fn, s.body, TIMEOUT.ANALYSIS) as { data: any; error: any };
      if (reqId !== aiReqIdRef.current) return;
      if (invokeErr) s.setErr(displayError(invokeErr, s.fail));
      else if (resp?.error) s.setErr(displayError({ message: resp.error }, "That part of the study could not be produced."));
      else s.set(resp);
    } catch (e) {
      if (reqId !== aiReqIdRef.current) return;
      s.setErr(e instanceof Error ? e.message : s.fail);
    } finally {
      if (reqId === aiReqIdRef.current) s.setLoading(false);
    }
  }, [aiEnabled]);


  const handleWordClick = useCallback(async (word: InterlinearWord, openDetail = true) => {
    setSelectedWord(word);
    setLexicon(null);
    setRelatedVerses([]);
    if (openDetail) onWordOpened?.();

    if (!data) return;

    let lex: LexiconEntry | null = null;
    let related: RelatedVerseRow[] = [];

    if (word.strongs_number) {
      [lex, related] = await Promise.all([
        fetchLexicon(word.strongs_number),
        fetchRelatedVerses(word.strongs_number, data.verse.id),
      ]);
      setLexicon(lex);
      setRelatedVerses(related);
    }

    fetchAllAi(
      { id: data.verse.id, ref: formatReference(data.verse), text: data.verse.text_kjv },
      word,
      lex,
      related,
      crossRefs,
    );
  }, [data, crossRefs, fetchAllAi]);

  useEffect(() => {
    if (!data) {
      setCrossRefs([]);
      return;
    }
    fetchCrossReferences(data.verse.id).then(setCrossRefs);
  }, [data]);

  // Auto-select default word on first load OR generate verse-level study otherwise
  useEffect(() => {
    if (!data || didAutoSelectRef.current) return;
    didAutoSelectRef.current = true;

    // If no interlinear data, switch away from the Greek/Hebrew tab
    if (!data.isFromDatabase) {
      onNoInterlinear?.();
    }

    if (activeReference === DEFAULT_REFERENCE) {
      const target = data.words.find(w => w.strongs_number === DEFAULT_STRONGS);
      if (target) {
        handleWordClick(target, false); // don't auto-open the sheet
        return;
      }
    }
    // Otherwise: fire all AI tabs verse-level so panels are never blank
    fetchAllAi(
      { id: data.verse.id, ref: formatReference(data.verse), text: data.verse.text_kjv },
      null, null, [], crossRefs,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, activeReference]);


  const verseRef = data ? formatReference(data.verse) : activeReference;

  const handleExportPdf = useCallback(async () => {
    if (!data) return;
    setExporting(true);
    try {
      const sections: StudyExportSection[] = [];

      // Greek / Hebrew word cards (DB only)
      if (data.isFromDatabase && data.words.length > 0) {
        const wordItems = data.words
          .filter(w => w.english_word)
          .map(w => {
            const parts = [w.english_word];
            if (w.greek_word) parts.push(`— ${w.greek_word}`);
            if (w.transliteration) parts.push(`(${w.transliteration})`);
            if (w.strongs_number) parts.push(`[${w.strongs_number}]`);
            return parts.join(" ");
          });
        sections.push({
          heading: "Greek / Hebrew",
          subheading: "Interlinear word breakdown",
          blocks: [{ type: "list", items: wordItems }],
        });
      }

      // Doctrinal
      if (doctrinal && !doctrinalError) {
        const blocks: ExportBlock[] = [];
        if (doctrinal.doctrinal_insight) {
          blocks.push({ type: "label", label: "Doctrinal Insight", text: doctrinal.doctrinal_insight });
        }
        if (doctrinal.theological_meaning) {
          blocks.push({ type: "label", label: "Theological Meaning", text: doctrinal.theological_meaning });
        }
        if (doctrinal.preaching_points?.length) {
          blocks.push({ type: "subheading", text: "Preaching Points" });
          blocks.push({ type: "list", items: doctrinal.preaching_points, ordered: true });
        }
        if (doctrinal.commentary) {
          blocks.push({ type: "label", label: "Commentary", text: doctrinal.commentary });
        }
        if (blocks.length) sections.push({ heading: "Doctrinal", blocks });
      }

      // Cross References
      if (crossRefs.length > 0) {
        const items = crossRefs.slice(0, 25).map(xr => {
          const ref = niceRef(xr.target_verse);
          return xr.text ? `${ref} — "${xr.text}"` : ref;
        });
        sections.push({ heading: "Cross References", blocks: [{ type: "list", items }] });
      }

      // Topical Chains
      if (topical?.topical_chains?.length && !topicalError) {
        const blocks: ExportBlock[] = [];
        topical.topical_chains.forEach(chain => {
          blocks.push({ type: "subheading", text: chain.theme });
          if (chain.summary) blocks.push({ type: "paragraph", text: chain.summary });
          if (chain.scriptures?.length) {
            blocks.push({ type: "list", items: chain.scriptures });
          }
          if (chain.progression_note) {
            blocks.push({ type: "label", label: "Progression", text: chain.progression_note });
          }
        });
        sections.push({ heading: "Topical Chains", blocks });
      }

      // Word Chain
      if (wordChain && !wordChainError) {
        const blocks: ExportBlock[] = [];
        const w = wordChain.word;
        if (w?.english) {
          const headerParts = [w.english];
          if (w.original) headerParts.push(`— ${w.original}`);
          if (w.transliteration) headerParts.push(`(${w.transliteration})`);
          if (w.strongs_number) headerParts.push(`[Strong's ${w.strongs_number}]`);
          blocks.push({ type: "label", label: "Word", text: headerParts.join(" ") });
          if (w.total_occurrences) {
            blocks.push({ type: "label", label: "Total occurrences", text: String(w.total_occurrences) });
          }
        }
        wordChain.occurrences?.forEach(occ => {
          if (occ.verse_text_kjv) {
            blocks.push({ type: "verse", reference: `${occ.era} · ${occ.reference}`, text: occ.verse_text_kjv });
          } else {
            blocks.push({ type: "subheading", text: `${occ.era} · ${occ.reference}` });
          }
          if (occ.usage_here) blocks.push({ type: "label", label: "Usage here", text: occ.usage_here });
          if (occ.adds_to_meaning) blocks.push({ type: "label", label: "Adds to meaning", text: occ.adds_to_meaning });
        });
        if (wordChain.full_picture) {
          blocks.push({ type: "subheading", text: "Full Picture" });
          if (wordChain.full_picture.across_usages) blocks.push({ type: "label", label: "Across all usages", text: wordChain.full_picture.across_usages });
          if (wordChain.full_picture.theological_significance) blocks.push({ type: "label", label: "Theological significance", text: wordChain.full_picture.theological_significance });
          if (wordChain.full_picture.changes_how_you_read_origin) blocks.push({ type: "label", label: "Changes how you read the original verse", text: wordChain.full_picture.changes_how_you_read_origin });
        }
        if (blocks.length) sections.push({ heading: "Word Chain", blocks });
      }

      // Doctrine Timeline
      if (doctrine && !doctrineError) {
        const blocks: ExportBlock[] = [];
        if (doctrine.doctrine_identified) {
          blocks.push({ type: "label", label: "Doctrine Identified", text: doctrine.doctrine_identified });
        }
        const renderTimeline = (entries: DoctrineTimelineEntry[] | undefined, title: string, key: "establishes" | "develops" | "fulfills") => {
          if (!entries?.length) return;
          blocks.push({ type: "subheading", text: title });
          entries.forEach(e => {
            if (e.verse_text_kjv) blocks.push({ type: "verse", reference: e.reference, text: e.verse_text_kjv });
            else blocks.push({ type: "subheading", text: e.reference });
            if (e[key]) blocks.push({ type: "paragraph", text: e[key] as string });
          });
        };
        renderTimeline(doctrine.ot_foundation, "Old Testament Foundation", "establishes");
        renderTimeline(doctrine.progressive_development, "Progressive Development", "develops");
        renderTimeline(doctrine.nt_fulfillment, "New Testament Fulfillment", "fulfills");
        if (doctrine.formation_implication) blocks.push({ type: "label", label: "Formation Implication", text: doctrine.formation_implication });
        if (doctrine.apostolic_significance?.trim()) blocks.push({ type: "label", label: "Apostolic Significance", text: doctrine.apostolic_significance });
        if (blocks.length) sections.push({ heading: "Doctrine Timeline", blocks });
      }

      // Translations
      if (translations && !translationsError) {
        const blocks: ExportBlock[] = [];
        if (translations.primary?.text) {
          blocks.push({ type: "verse", reference: translations.primary.label || "King James Version (1611)", text: translations.primary.text });
        }
        translations.comparisons?.forEach(c => {
          blocks.push({ type: "verse", reference: `${c.label}${c.abbreviation ? ` (${c.abbreviation})` : ""}`, text: c.text });
        });
        if (translations.word_differences?.length) {
          blocks.push({ type: "subheading", text: "Word Difference Analysis" });
          translations.word_differences.forEach(d => {
            const head = `${d.kjv_word}${d.original_word ? ` — ${d.original_word}` : ""}${d.original_transliteration ? ` (${d.original_transliteration})` : ""}`;
            blocks.push({ type: "subheading", text: head });
            d.other_renderings?.forEach(r => {
              blocks.push({ type: "label", label: r.translation, text: r.rendering });
            });
            if (d.explanation) {
              blocks.push({ type: "label", label: `More accurate to original${d.more_accurate ? `: ${d.more_accurate}` : ""}`, text: d.explanation });
            }
            if (d.doctrinal_impact?.trim()) {
              blocks.push({ type: "label", label: "Doctrinal impact", text: d.doctrinal_impact });
            }
          });
        }
        if (translations.verdict) {
          blocks.push({ type: "subheading", text: "Translation Verdict" });
          if (translations.verdict.best_preserves_meaning) blocks.push({ type: "label", label: "Best preserves meaning", text: translations.verdict.best_preserves_meaning });
          if (translations.verdict.weakens_doctrine?.trim()) blocks.push({ type: "label", label: "Weakens doctrine", text: translations.verdict.weakens_doctrine });
          if (translations.verdict.why_kjv_preferred) blocks.push({ type: "label", label: "Why KJV remains preferred", text: translations.verdict.why_kjv_preferred });
        }
        if (blocks.length) sections.push({ heading: "Translations", blocks });
      }

      // Perspectives
      if (perspectives && !perspectivesError) {
        const blocks: ExportBlock[] = [];
        if (perspectives.historical_church) {
          blocks.push({ type: "subheading", text: "Historical Church Understanding" });
          if (perspectives.historical_church.summary) blocks.push({ type: "paragraph", text: perspectives.historical_church.summary });
          perspectives.historical_church.fathers?.forEach(f => {
            blocks.push({ type: "label", label: `${f.name}${f.century ? ` · ${f.century}` : ""}`, text: f.view });
          });
        }
        if (perspectives.reformation) {
          blocks.push({ type: "subheading", text: "Reformation Perspective" });
          if (perspectives.reformation.summary) blocks.push({ type: "paragraph", text: perspectives.reformation.summary });
          if (perspectives.reformation.points?.length) {
            blocks.push({ type: "list", items: perspectives.reformation.points });
          }
        }
        if (perspectives.evangelical_protestant) {
          blocks.push({ type: "subheading", text: "Evangelical / Protestant Perspective" });
          if (perspectives.evangelical_protestant.summary) blocks.push({ type: "paragraph", text: perspectives.evangelical_protestant.summary });
          if (perspectives.evangelical_protestant.agreements?.length) {
            blocks.push({ type: "label", label: "Agreements with Apostolic", text: perspectives.evangelical_protestant.agreements.join(" • ") });
          }
          if (perspectives.evangelical_protestant.differences_from_apostolic?.length) {
            blocks.push({ type: "label", label: "Where they differ", text: perspectives.evangelical_protestant.differences_from_apostolic.join(" • ") });
          }
        }
        if (perspectives.apostolic_analysis) {
          blocks.push({ type: "subheading", text: "Apostolic / Oneness Analysis" });
          if (perspectives.apostolic_analysis.interpretation) blocks.push({ type: "paragraph", text: perspectives.apostolic_analysis.interpretation });
          const c = perspectives.apostolic_analysis.consistency;
          if (c?.original_language) blocks.push({ type: "label", label: "Original language", text: c.original_language });
          if (c?.historical_context) blocks.push({ type: "label", label: "Historical context", text: c.historical_context });
          if (c?.progressive_revelation) blocks.push({ type: "label", label: "Progressive revelation", text: c.progressive_revelation });
          if (c?.full_counsel) blocks.push({ type: "label", label: "Full counsel of Scripture", text: c.full_counsel });
          if (perspectives.apostolic_analysis.what_others_miss) {
            blocks.push({ type: "label", label: "What others miss", text: perspectives.apostolic_analysis.what_others_miss });
          }
        }
        if (perspectives.formation_question) {
          blocks.push({ type: "label", label: "Formation Question", text: perspectives.formation_question });
        }
        if (blocks.length) sections.push({ heading: "Interpretive Perspectives", blocks });
      }

      if (sections.length === 0) {
        toast.error("No loaded study content to export yet.");
        return;
      }

      const userName =
        (user?.user_metadata?.display_name as string | undefined) ||
        (user?.user_metadata?.full_name as string | undefined) ||
        user?.email ||
        null;

      exportStudyToPdf({
        verseReference: verseRef,
        verseText: data.verse.text_kjv,
        userName,
        sections,
      });
      toast.success("Study export saved");
    } catch (err) {
      console.error("PDF export failed:", err);
      toast.error("Could not generate PDF — please try again.");
    } finally {
      setExporting(false);
    }
  }, [data, verseRef, user, doctrinal, doctrinalError, crossRefs, topical, topicalError, wordChain, wordChainError, doctrine, doctrineError, translations, translationsError, perspectives, perspectivesError]);

  /** Point the desk at a different verse and clear everything derived. */
  const openVerse = useCallback((ref: string) => {
    setActiveReference(ref);
    loadVerse(ref);
    setSelectedWord(null);
    setLexicon(null);
    setRelatedVerses([]);
    resetAiState();
    didAutoSelectRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadVerse]);

  return {
    data, loading, error, loadVerse,
    activeReference, verseRef, openVerse,
    selectedWord, lexicon, relatedVerses, crossRefs,
    selectWord: handleWordClick,
    doctrinal, doctrinalLoading, doctrinalError,
    topical, topicalLoading, topicalError,
    wordChain, wordChainLoading, wordChainError,
    doctrine, doctrineLoading, doctrineError,
    translations, translationsLoading, translationsError,
    perspectives, perspectivesLoading, perspectivesError,
    exporting, exportPdf: handleExportPdf,
    ensurePanel, aiContextVersion,
  };
}
