import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search, Languages, Link2, BookOpen, Sparkles, Compass,
  Loader2, AlertTriangle, Database, Cloud, X, ArrowRight,
  GitBranch, ScrollText, Scale, Users, Download,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { exportStudyToPdf, type StudyExportSection, type ExportBlock } from "@/lib/exportStudyPdf";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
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
import { SelectionNotePopup, useContainerSelection } from "@/components/notes/SelectionNotePopup";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

const DEFAULT_REFERENCE = "Romans 1:16";
const DEFAULT_STRONGS = "G2098"; // gospel

interface DoctrinalPayload {
  doctrinal_insight: string;
  theological_meaning: string;
  preaching_points: string[];
  commentary: string;
}

interface TopicalChainsPayload {
  topical_chains: { theme: string; summary: string; scriptures: string[]; progression_note?: string }[];
}

interface WordChainPayload {
  word: {
    english: string;
    original?: string;
    transliteration?: string;
    strongs_number?: string;
    total_occurrences?: number;
  };
  occurrences: {
    era: string;
    reference: string;
    verse_text_kjv: string;
    usage_here: string;
    adds_to_meaning: string;
  }[];
  full_picture: {
    across_usages: string;
    theological_significance: string;
    changes_how_you_read_origin: string;
  };
}

interface DoctrineTimelineEntry {
  reference: string;
  verse_text_kjv: string;
  establishes?: string;
  develops?: string;
  fulfills?: string;
}

interface DoctrineTimelinePayload {
  doctrine_identified: string;
  ot_foundation: DoctrineTimelineEntry[];
  progressive_development: DoctrineTimelineEntry[];
  nt_fulfillment: DoctrineTimelineEntry[];
  formation_implication: string;
  apostolic_significance: string;
}

interface TranslationComparePayload {
  primary: { label: string; text: string };
  comparisons: { label: string; abbreviation: string; text: string }[];
  word_differences: {
    kjv_word: string;
    other_renderings: { translation: string; rendering: string }[];
    original_word?: string;
    original_transliteration?: string;
    more_accurate?: string;
    explanation: string;
    doctrinal_impact?: string;
  }[];
  verdict: {
    best_preserves_meaning: string;
    weakens_doctrine?: string;
    why_kjv_preferred: string;
  };
}

interface PerspectivesPayload {
  historical_church?: {
    summary?: string;
    fathers?: { name: string; century?: string; view: string }[];
  };
  reformation?: {
    summary?: string;
    points?: string[];
  };
  evangelical_protestant?: {
    summary?: string;
    agreements?: string[];
    differences_from_apostolic?: string[];
  };
  apostolic_analysis?: {
    interpretation?: string;
    consistency?: {
      original_language?: string;
      historical_context?: string;
      progressive_revelation?: string;
      full_counsel?: string;
    };
    what_others_miss?: string;
  };
  formation_question?: string;
}

const niceRef = (id: string) => id.replace(/_/g, " ").replace(/ (\d+) (\d+)$/, " $1:$2");

export default function StudyTools() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialRef = searchParams.get("ref")?.trim() || DEFAULT_REFERENCE;
  const [searchInput, setSearchInput] = useState(initialRef);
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

  const [activePanel, setActivePanel] = useState<
    "doctrinal" | "commentary" | "cross_refs" | "topical" | "word_chain" | "doctrine" | "translations" | "perspectives"
  >("doctrinal");
  const [detailOpen, setDetailOpen] = useState(false);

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

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const ref = searchInput.trim();
    if (!ref) return;
    setActiveReference(ref);
    loadVerse(ref);
    setSelectedWord(null);
    setLexicon(null);
    setRelatedVerses([]);
    resetAiState();
    didAutoSelectRef.current = false;
  };

  const navigateToVerse = (ref: string) => {
    setSearchInput(ref);
    setActiveReference(ref);
    loadVerse(ref);
    setSelectedWord(null);
    setLexicon(null);
    setRelatedVerses([]);
    resetAiState();
    setDetailOpen(false);
    didAutoSelectRef.current = false;
  };

  // Fire all 6 AI tabs in parallel via Promise.allSettled.
  // None waits for another to start.
  const fetchAllAi = useCallback(async (
    verse: { id: string; ref: string; text: string },
    word: InterlinearWord | null,
    lex: LexiconEntry | null,
    related: RelatedVerseRow[],
    xrefs: { target_verse: string }[],
  ) => {
    const reqId = ++aiReqIdRef.current;
    setDoctrinalLoading(true); setDoctrinalError(null);
    setTopicalLoading(true); setTopicalError(null);
    setWordChainLoading(true); setWordChainError(null);
    setDoctrineLoading(true); setDoctrineError(null);
    setTranslationsLoading(true); setTranslationsError(null);
    setPerspectivesLoading(true); setPerspectivesError(null);

    const wordPayload = word ? {
      english: word.english_word ?? "",
      greek: word.greek_word ?? undefined,
      transliteration: word.transliteration ?? undefined,
      strongs_number: word.strongs_number ?? undefined,
      definition: lex?.definition ?? undefined,
      extended_definition: lex?.extended_definition ?? undefined,
    } : undefined;

    const doctrinalCall = invokeEdgeFunction("doctrinal-insight", {
        verse_reference: verse.ref,
        verse_text: verse.text,
        selected_word: wordPayload,
        related_verses: related.slice(0, 6).map(r => ({ verse_id: r.verse_id, text: r.text ?? undefined })),
        cross_references: xrefs.slice(0, 12).map(x => x.target_verse),
      },
      TIMEOUT.ANALYSIS,
    );

    const topicalCall = invokeEdgeFunction("topical-chains", {
        verse_reference: verse.ref,
        verse_text: verse.text,
        selected_word: wordPayload,
      },
      TIMEOUT.ANALYSIS,
    );

    const wordChainCall = invokeEdgeFunction("word-chain", {
        verse_reference: verse.ref,
        verse_text: verse.text,
        selected_word: wordPayload,
        related_verses: related.slice(0, 12).map(r => ({ verse_id: r.verse_id, text: r.text ?? undefined })),
        total_occurrences: related.length || undefined,
      },
      TIMEOUT.ANALYSIS,
    );

    const doctrineCall = invokeEdgeFunction("doctrine-timeline", {
        verse_reference: verse.ref,
        verse_text: verse.text,
        selected_word: wordPayload,
      },
      TIMEOUT.ANALYSIS,
    );

    const translationsCall = invokeEdgeFunction("translation-compare", {
        verse_reference: verse.ref,
        verse_text: verse.text,
        selected_word: wordPayload,
      },
      TIMEOUT.ANALYSIS,
    );

    const perspectivesCall = invokeEdgeFunction("interpretive-perspectives", {
        verse_reference: verse.ref,
        verse_text: verse.text,
        selected_word: wordPayload,
      },
      TIMEOUT.ANALYSIS,
    );

    const [doctrinalRes, topicalRes, wordChainRes, doctrineRes, translationsRes, perspectivesRes] = await Promise.allSettled([
      doctrinalCall, topicalCall, wordChainCall, doctrineCall, translationsCall, perspectivesCall,
    ]);

    if (reqId !== aiReqIdRef.current) return;

    // Doctrinal result
    if (doctrinalRes.status === "fulfilled") {
      const { data: resp, error: invokeErr } = doctrinalRes.value as { data: any; error: any };
      if (invokeErr) {
        setDoctrinalError(displayError(invokeErr, "Failed to load doctrinal study"));
      } else if (resp?.error) {
        setDoctrinalError(displayError({ message: resp.error }, "That part of the study could not be produced."));
      } else {
        setDoctrinal(resp as DoctrinalPayload);
      }
    } else {
      setDoctrinalError(doctrinalRes.reason instanceof Error ? doctrinalRes.reason.message : "Failed to load doctrinal study");
    }
    setDoctrinalLoading(false);

    // Topical result
    if (topicalRes.status === "fulfilled") {
      const { data: resp, error: invokeErr } = topicalRes.value as { data: any; error: any };
      if (invokeErr) {
        setTopicalError(displayError(invokeErr, "Failed to load topical chains"));
      } else if (resp?.error) {
        setTopicalError(displayError({ message: resp.error }, "That part of the study could not be produced."));
      } else {
        setTopical(resp as TopicalChainsPayload);
      }
    } else {
      setTopicalError(topicalRes.reason instanceof Error ? topicalRes.reason.message : "Failed to load topical chains");
    }
    setTopicalLoading(false);

    // Word chain result
    if (wordChainRes.status === "fulfilled") {
      const { data: resp, error: invokeErr } = wordChainRes.value as { data: any; error: any };
      if (invokeErr) {
        setWordChainError(displayError(invokeErr, "Failed to load word chain"));
      } else if (resp?.error) {
        setWordChainError(displayError({ message: resp.error }, "That part of the study could not be produced."));
      } else {
        setWordChain(resp as WordChainPayload);
      }
    } else {
      setWordChainError(wordChainRes.reason instanceof Error ? wordChainRes.reason.message : "Failed to load word chain");
    }
    setWordChainLoading(false);

    // Doctrine timeline result
    if (doctrineRes.status === "fulfilled") {
      const { data: resp, error: invokeErr } = doctrineRes.value as { data: any; error: any };
      if (invokeErr) {
        setDoctrineError(displayError(invokeErr, "Failed to load doctrine timeline"));
      } else if (resp?.error) {
        setDoctrineError(displayError({ message: resp.error }, "That part of the study could not be produced."));
      } else {
        setDoctrine(resp as DoctrineTimelinePayload);
      }
    } else {
      setDoctrineError(doctrineRes.reason instanceof Error ? doctrineRes.reason.message : "Failed to load doctrine timeline");
    }
    setDoctrineLoading(false);

    // Translations result
    if (translationsRes.status === "fulfilled") {
      const { data: resp, error: invokeErr } = translationsRes.value as { data: any; error: any };
      if (invokeErr) {
        setTranslationsError(displayError(invokeErr, "Failed to load translations"));
      } else if (resp?.error) {
        setTranslationsError(displayError({ message: resp.error }, "That part of the study could not be produced."));
      } else {
        setTranslations(resp as TranslationComparePayload);
      }
    } else {
      setTranslationsError(translationsRes.reason instanceof Error ? translationsRes.reason.message : "Failed to load translations");
    }
    setTranslationsLoading(false);

    // Perspectives result
    if (perspectivesRes.status === "fulfilled") {
      const { data: resp, error: invokeErr } = perspectivesRes.value as { data: any; error: any };
      if (invokeErr) {
        setPerspectivesError(displayError(invokeErr, "Failed to load perspectives"));
      } else if (resp?.error) {
        setPerspectivesError(displayError({ message: resp.error }, "That part of the study could not be produced."));
      } else {
        setPerspectives(resp as PerspectivesPayload);
      }
    } else {
      setPerspectivesError(perspectivesRes.reason instanceof Error ? perspectivesRes.reason.message : "Failed to load perspectives");
    }
    setPerspectivesLoading(false);
  }, []);

  const handleWordClick = useCallback(async (word: InterlinearWord, openDetail = true) => {
    setSelectedWord(word);
    setLexicon(null);
    setRelatedVerses([]);
    if (openDetail) setDetailOpen(true);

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

  // Load cross references whenever verse changes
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
    if (!data.isFromDatabase && activePanel === "doctrinal") {
      setActivePanel("commentary");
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

  const toolsContainerRef = useRef<HTMLDivElement>(null);
  const { selection: toolsSelection, clear: clearToolsSelection } = useContainerSelection(toolsContainerRef);

  // ---- Export to PDF ----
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

  return (
    <div className="mos-study-tools h-full overflow-y-auto bg-background" ref={toolsContainerRef}>
      {toolsSelection && (
        <SelectionNotePopup
          selectedText={toolsSelection.text}
          position={toolsSelection.position}
          source="study_tools"
          sourceReference={verseRef}
          onClose={clearToolsSelection}
        />
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">

        {/* Header
            "Study Tools" said nothing about what this page does, and sat beside
            "Study Engine" saying nothing either. This one looks a verse up in
            the reference tables; the Engine writes a study with AI. Both are
            useful, and the names now say which is which. */}
        <header className="space-y-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-accent font-semibold">
            <Languages className="h-4 w-4" />
            One verse, looked up
          </div>
          <h1 className="font-display text-3xl lg:text-4xl text-foreground">
            Verse Reference
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Put in a verse and read what the text actually says: every word's Greek or Hebrew
            root and lexical meaning, the passages it links to, how the translations differ,
            and where the doctrine it carries is established. Drawn from your own reference
            tables — the same answer every time, straight away.
          </p>
          <p className="text-xs text-muted-foreground/70 max-w-2xl pt-1">
            Looking for a written study on a subject rather than one verse?{" "}
            <button
              type="button"
              onClick={() => navigate("/study-engine")}
              className="text-accent hover:underline font-medium"
            >
              Open the Study Engine
            </button>.
          </p>
        </header>

        {/* Search + Export */}
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Romans 1:16"
              className="pl-9 h-11 bg-card"
            />
          </div>
          <Button type="submit" disabled={loading} className="h-11 px-6">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Open Verse"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleExportPdf}
            disabled={!data || exporting}
            className="h-11 px-5 gap-2 border-accent/40 text-accent hover:bg-accent/10 hover:text-accent"
            title="Export the loaded study tabs as a PDF"
          >
            {exporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="hidden sm:inline">Preparing your study export…</span>
                <span className="sm:hidden">Preparing…</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Export Study</span>
              </>
            )}
          </Button>
        </form>

        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="text-sm text-destructive">{error}</div>
          </div>
        )}

        {data && (
          <>
            {/* Verse display */}
            <section className="rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] overflow-hidden">
              <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-muted/20">
                <div className="flex items-center gap-3">
                  <BookOpen className="h-4 w-4 text-accent" />
                  <h2 className="font-serif text-lg text-foreground">{verseRef}</h2>
                  <Badge variant="outline" className="text-[10px]">KJV</Badge>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] gap-1.5",
                    data.isFromDatabase ? "border-accent/40 text-accent" : "border-muted-foreground/40 text-muted-foreground",
                  )}
                >
                  {data.isFromDatabase ? <><Database className="h-3 w-3" /> Interlinear loaded</> : <><Cloud className="h-3 w-3" /> Bible API · no interlinear data yet</>}
                </Badge>
              </div>
              <div className="p-6">
                <p className="font-serif text-xl leading-relaxed text-foreground">
                  {data.verse.text_kjv}
                </p>
              </div>
            </section>

            {/* Study panels — Greek/Hebrew first */}
            <Tabs value={activePanel} onValueChange={(v) => setActivePanel(v as typeof activePanel)}>
              <TabsList className="bg-card border border-border flex-wrap h-auto">
                <TabsTrigger
                  value="doctrinal"
                  disabled={!data.isFromDatabase}
                  className={cn("gap-2", !data.isFromDatabase && "opacity-50 cursor-not-allowed")}
                  title={!data.isFromDatabase ? "Interlinear data not available for this passage" : undefined}
                >
                  <Languages className="h-3.5 w-3.5" /> Greek / Hebrew
                </TabsTrigger>
                <TabsTrigger value="commentary" className="gap-2">
                  <Sparkles className="h-3.5 w-3.5" /> Doctrinal
                </TabsTrigger>
                <TabsTrigger value="cross_refs" className="gap-2">
                  <Link2 className="h-3.5 w-3.5" /> Cross References
                </TabsTrigger>
                <TabsTrigger value="topical" className="gap-2">
                  <Compass className="h-3.5 w-3.5" /> Topical Chains
                </TabsTrigger>
                <TabsTrigger value="word_chain" className="gap-2">
                  <GitBranch className="h-3.5 w-3.5" /> Word Chain
                </TabsTrigger>
                <TabsTrigger value="doctrine" className="gap-2">
                  <ScrollText className="h-3.5 w-3.5" /> Doctrine
                </TabsTrigger>
                <TabsTrigger value="translations" className="gap-2">
                  <Scale className="h-3.5 w-3.5" /> Translations
                </TabsTrigger>
                <TabsTrigger value="perspectives" className="gap-2">
                  <Users className="h-3.5 w-3.5" /> Perspectives
                </TabsTrigger>
              </TabsList>

              {/* Greek/Hebrew word cards */}
              <TabsContent value="doctrinal" className="mt-4 space-y-4">
                {!data.isFromDatabase && (
                  <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 px-4 py-3">
                    <Cloud className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Interlinear and word study data is not yet available for this passage.
                      Doctrinal, commentary, and topical insights are still active below.
                    </p>
                  </div>
                )}
                <PanelCard>
                  <SectionHeading icon={<Languages className="h-3.5 w-3.5" />}>
                    Tap a word to open its study
                  </SectionHeading>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {data.words.map((w) => {
                      const isSelected = selectedWord?.position === w.position;
                      const hasStrongs = !!w.strongs_number;
                      return (
                        <button
                          key={w.position}
                          onClick={() => handleWordClick(w)}
                          disabled={!hasStrongs && !data.isFromDatabase}
                          className={cn(
                            "group relative text-left rounded-xl border p-3 transition-all",
                            "bg-card hover:shadow-[var(--shadow-soft)]",
                            isSelected
                              ? "border-accent bg-accent/10 shadow-[var(--shadow-soft)]"
                              : hasStrongs
                                ? "border-border hover:border-accent/50 hover:bg-accent/[0.04]"
                                : "border-border/50 opacity-60 cursor-default",
                          )}
                        >
                          <div className="flex items-baseline justify-between gap-2 mb-1">
                            <span className="font-serif text-base text-foreground leading-tight">
                              {w.english_word}
                            </span>
                            {hasStrongs && (
                              <span className="text-[9px] font-mono text-accent/70 shrink-0">
                                {w.strongs_number}
                              </span>
                            )}
                          </div>
                          {w.greek_word && (
                            <div className="font-serif text-sm text-accent leading-tight">
                              {w.greek_word}
                            </div>
                          )}
                          {w.transliteration && (
                            <div className="text-[11px] italic text-muted-foreground mt-0.5">
                              {w.transliteration}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </PanelCard>
              </TabsContent>

              {/* Doctrinal */}
              <TabsContent value="commentary" className="mt-4">
                <DoctrinalPanel
                  loading={doctrinalLoading}
                  error={doctrinalError}
                  data={doctrinal}
                />
              </TabsContent>

              {/* Cross references */}
              <TabsContent value="cross_refs" className="mt-4">
                <PanelCard>
                  <SectionHeading icon={<Link2 className="h-3.5 w-3.5" />}>
                    Cross References for {verseRef}
                  </SectionHeading>
                  {crossRefs.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic py-4">
                      No cross references loaded for this verse yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {crossRefs.map((xr) => {
                        const ref = niceRef(xr.target_verse);
                        return (
                          <button
                            key={xr.target_verse}
                            onClick={() => navigateToVerse(ref)}
                            className="w-full text-left rounded-lg border border-border bg-card hover:bg-accent/5 hover:border-accent/40 px-4 py-3 transition-all group"
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-xs font-semibold text-accent">{ref}</span>
                              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            {xr.text ? (
                              <p className="text-sm text-foreground/80 leading-relaxed group-hover:text-foreground">
                                {xr.text}
                              </p>
                            ) : (
                              <p className="text-xs italic text-muted-foreground">Verse text not loaded yet — tap to open.</p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </PanelCard>
              </TabsContent>

              {/* Topical chains */}
              <TabsContent value="topical" className="mt-4">
                <PanelCard>
                  <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>
                    Topical Chains {selectedWord?.strongs_number ? `· ${selectedWord.english_word} (${selectedWord.strongs_number})` : `· ${verseRef}`}
                  </SectionHeading>
                  {topicalLoading && !topical ? (
                    <PanelLoading label="Mapping topical chains…" />
                  ) : topicalError ? (
                    <div className="flex items-start gap-3 text-sm text-destructive">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>{topicalError}</div>
                    </div>
                  ) : topical?.topical_chains?.length ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      {topical.topical_chains.map((chain, i) => (
                        <div
                          key={i}
                          className="group relative rounded-xl border border-border bg-gradient-to-br from-muted/30 via-background to-muted/10 p-5 transition-all hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5"
                        >
                          <div className="flex items-start gap-2 mb-2">
                            <span className="mt-1 text-accent">🔹</span>
                            <h4 className="font-serif text-base leading-snug text-foreground">{chain.theme}</h4>
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed mb-4 pl-6">
                            {chain.summary}
                          </p>
                          <div className="space-y-1.5 pl-6 mb-3">
                            {chain.scriptures.map((s, j) => (
                              <div
                                key={j}
                                className="flex items-center gap-2 text-sm font-mono text-accent/90 hover:text-accent cursor-pointer transition-colors"
                                onClick={() => loadVerse(s)}
                              >
                                <span className="h-1 w-1 rounded-full bg-accent/60" />
                                {s}
                              </div>
                            ))}
                          </div>
                          {chain.progression_note && (
                            <div className="pl-6 pt-3 border-t border-border/50">
                              <p className="text-xs italic text-muted-foreground/80 leading-relaxed">
                                <span className="text-accent/70 not-italic font-medium">Progression: </span>
                                {chain.progression_note}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <PanelLoading label="Building topical chains…" />
                  )}
                </PanelCard>
              </TabsContent>

              {/* Word Chain */}
              <TabsContent value="word_chain" className="mt-4">
                <WordChainPanel
                  loading={wordChainLoading}
                  error={wordChainError}
                  data={wordChain}
                  onNavigateVerse={(ref) => loadVerse(ref)}
                />
              </TabsContent>

              {/* Doctrine Timeline */}
              <TabsContent value="doctrine" className="mt-4">
                <DoctrineTimelinePanel
                  loading={doctrineLoading}
                  error={doctrineError}
                  data={doctrine}
                  onNavigateVerse={(ref) => loadVerse(ref)}
                />
              </TabsContent>

              {/* Translations */}
              <TabsContent value="translations" className="mt-4">
                <TranslationsPanel
                  loading={translationsLoading}
                  error={translationsError}
                  data={translations}
                />
              </TabsContent>

              {/* Interpretive Perspectives */}
              <TabsContent value="perspectives" className="mt-4">
                <PerspectivesPanel
                  loading={perspectivesLoading}
                  error={perspectivesError}
                  data={perspectives}
                />
              </TabsContent>
            </Tabs>
          </>
        )}

        {/* Word Detail Sheet */}
        <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
          <SheetContent side="right" className="w-full sm:max-w-md p-0 bg-card border-l border-border">
            <SheetHeader className="px-6 pt-6 pb-4 border-b border-border">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-accent font-semibold">
                <Languages className="h-3 w-3" /> Word Study
              </div>
              <SheetTitle className="font-serif text-2xl text-foreground text-left">
                {selectedWord?.english_word ?? "—"}
              </SheetTitle>
            </SheetHeader>

            <ScrollArea className="h-[calc(100vh-7.5rem)]">
              <div className="px-6 py-5 space-y-5">
                {selectedWord && (
                  <>
                    {/* Original language block */}
                    <div className="rounded-xl border border-accent/20 bg-accent/[0.04] p-4 space-y-2">
                      {selectedWord.greek_word && (
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-serif text-2xl text-accent">{selectedWord.greek_word}</span>
                          {selectedWord.strongs_number && (
                            <Badge variant="outline" className="font-mono text-xs border-accent/40 text-accent">
                              Strong's {selectedWord.strongs_number}
                            </Badge>
                          )}
                        </div>
                      )}
                      {selectedWord.transliteration && (
                        <div className="text-sm italic text-muted-foreground">
                          {selectedWord.transliteration}
                        </div>
                      )}
                      {!selectedWord.greek_word && !selectedWord.strongs_number && (
                        <p className="text-xs italic text-muted-foreground">
                          No original-language data loaded for this word yet.
                        </p>
                      )}
                    </div>

                    {/* Lexicon */}
                    {lexicon ? (
                      <div className="space-y-3">
                        {lexicon.definition && (
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                              Definition
                            </div>
                            <p className="text-base font-medium text-foreground leading-relaxed">
                              {lexicon.definition}
                            </p>
                          </div>
                        )}
                        {lexicon.extended_definition && (
                          <div>
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                              Extended
                            </div>
                            <p className="text-sm text-foreground/80 leading-relaxed">
                              {lexicon.extended_definition}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : selectedWord.strongs_number ? (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground italic">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Loading lexicon entry…
                      </div>
                    ) : null}

                    {/* Related verses */}
                    {relatedVerses.length > 0 && (
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
                          Related verses · same root ({relatedVerses.length})
                        </div>
                        <div className="space-y-1.5">
                          {relatedVerses.map((rv) => {
                            const ref = niceRef(rv.verse_id);
                            return (
                              <button
                                key={rv.verse_id}
                                onClick={() => navigateToVerse(ref)}
                                className="w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-accent/10 border border-transparent hover:border-accent/30 transition-all group"
                              >
                                <div className="font-mono text-xs text-accent mb-0.5">{ref}</div>
                                {rv.text && (
                                  <p className="text-foreground/70 line-clamp-2 group-hover:text-foreground text-[13px] leading-relaxed">
                                    "{rv.text}"
                                  </p>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}

/* ─── Sub-components ─── */

function PanelCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
      {children}
    </div>
  );
}

function PanelLoading({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <Loader2 className="h-6 w-6 text-accent animate-spin" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function DoctrinalPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: DoctrinalPayload | null;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Building doctrinal study…" /></PanelCard>;
  }
  if (error) {
    return (
      <PanelCard>
        <div className="flex items-start gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      </PanelCard>
    );
  }
  if (!data) {
    return <PanelCard><PanelLoading label="Preparing study…" /></PanelCard>;
  }
  return (
    <div className="space-y-4">
      <PanelCard>
        <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Doctrinal Insight</SectionHeading>
        <p className="whitespace-pre-wrap leading-relaxed text-foreground">{data.doctrinal_insight}</p>
      </PanelCard>
      <PanelCard>
        <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Theological Meaning</SectionHeading>
        <p className="whitespace-pre-wrap leading-relaxed text-foreground">{data.theological_meaning}</p>
      </PanelCard>
      <PanelCard>
        <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Preaching Points</SectionHeading>
        <ol className="space-y-3 list-decimal list-outside pl-5 marker:text-accent marker:font-semibold">
          {data.preaching_points.map((p, i) => (
            <li key={i} className="text-foreground leading-relaxed pl-1">{p}</li>
          ))}
        </ol>
      </PanelCard>
      {data.commentary && (
        <PanelCard>
          <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Commentary</SectionHeading>
          <p className="whitespace-pre-wrap leading-relaxed text-foreground">{data.commentary}</p>
        </PanelCard>
      )}
    </div>
  );
}

function SectionHeading({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-accent font-semibold mb-3">
      {icon}
      {children}
    </div>
  );
}

function WordChainPanel({
  loading, error, data, onNavigateVerse,
}: {
  loading: boolean;
  error: string | null;
  data: WordChainPayload | null;
  onNavigateVerse: (ref: string) => void;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Tracing word through Scripture…" /></PanelCard>;
  }
  if (error) {
    return (
      <PanelCard>
        <div className="flex items-start gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      </PanelCard>
    );
  }
  if (!data) {
    return <PanelCard><PanelLoading label="Preparing word chain…" /></PanelCard>;
  }

  const w = data.word ?? { english: "" };
  const occurrences = data.occurrences ?? [];

  return (
    <div className="space-y-4">
      {/* Header */}
      <PanelCard>
        <SectionHeading icon={<GitBranch className="h-3.5 w-3.5" />}>Word Chain</SectionHeading>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="font-serif text-2xl text-foreground">
              {w.english || "—"}
              {w.original && (
                <span className="ml-3 text-accent font-serif">{w.original}</span>
              )}
            </h3>
            {w.transliteration && (
              <div className="text-sm italic text-muted-foreground mt-1">
                {w.transliteration}
                {w.strongs_number && (
                  <span className="ml-3 font-mono not-italic text-accent/80">Strong's {w.strongs_number}</span>
                )}
              </div>
            )}
          </div>
          {typeof w.total_occurrences === "number" && w.total_occurrences > 0 && (
            <Badge variant="outline" className="text-xs border-accent/40 text-accent">
              {w.total_occurrences} occurrences in Scripture
            </Badge>
          )}
        </div>
      </PanelCard>

      {/* Timeline */}
      <PanelCard>
        <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Canonical Timeline</SectionHeading>
        {occurrences.length === 0 ? (
          <p className="text-sm text-muted-foreground italic py-4">No occurrences returned.</p>
        ) : (
          <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-accent/30">
            {occurrences.map((occ, i) => (
              <div key={i} className="relative">
                <span className="absolute -left-[18px] top-1.5 h-3 w-3 rounded-full bg-accent ring-2 ring-background" />
                <div className="rounded-xl border border-border bg-card p-4 hover:border-accent/40 transition-all">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider border-accent/40 text-accent">
                        {occ.era}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => onNavigateVerse(occ.reference)}
                        className="text-sm font-semibold text-accent hover:underline"
                      >
                        {occ.reference}
                      </button>
                    </div>
                  </div>
                  {occ.verse_text_kjv && (
                    <p className="font-serif text-sm leading-relaxed text-foreground/90 mb-3 italic">
                      "{occ.verse_text_kjv}"
                    </p>
                  )}
                  {occ.usage_here && (
                    <div className="mb-2">
                      <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                        Usage here
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{occ.usage_here}</p>
                    </div>
                  )}
                  {occ.adds_to_meaning && (
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                        Adds to meaning
                      </div>
                      <p className="text-sm text-foreground/80 leading-relaxed">{occ.adds_to_meaning}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </PanelCard>

      {/* Full Picture */}
      {data.full_picture && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Full Picture</SectionHeading>
          <div className="space-y-4">
            {data.full_picture.across_usages && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Across all usages
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {data.full_picture.across_usages}
                </p>
              </div>
            )}
            {data.full_picture.theological_significance && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Theological significance
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {data.full_picture.theological_significance}
                </p>
              </div>
            )}
            {data.full_picture.changes_how_you_read_origin && (
              <div className="rounded-lg border border-accent/30 bg-accent/[0.04] p-4">
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Changes how you read the original verse
                </div>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {data.full_picture.changes_how_you_read_origin}
                </p>
              </div>
            )}
          </div>
        </PanelCard>
      )}
    </div>
  );
}

/* ─── Doctrine Timeline Panel ─── */

function DoctrineTimelinePanel({
  loading, error, data, onNavigateVerse,
}: {
  loading: boolean;
  error: string | null;
  data: DoctrineTimelinePayload | null;
  onNavigateVerse: (ref: string) => void;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Tracing doctrine through Scripture…" /></PanelCard>;
  }
  if (error) {
    return (
      <PanelCard>
        <div className="flex items-start gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      </PanelCard>
    );
  }
  if (!data) {
    return <PanelCard><PanelLoading label="Preparing doctrine timeline…" /></PanelCard>;
  }

  const ot = data.ot_foundation ?? [];
  const dev = data.progressive_development ?? [];
  const nt = data.nt_fulfillment ?? [];

  return (
    <div className="space-y-4">
      {/* Doctrine identified */}
      <PanelCard>
        <SectionHeading icon={<ScrollText className="h-3.5 w-3.5" />}>Doctrine Identified</SectionHeading>
        <p className="font-serif text-lg leading-relaxed text-foreground">
          {data.doctrine_identified || "—"}
        </p>
      </PanelCard>

      {/* OT Foundation */}
      {ot.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Old Testament Foundation</SectionHeading>
          <DoctrineTimelineSection
            entries={ot}
            noteLabel="Establishes"
            noteKey="establishes"
            onNavigateVerse={onNavigateVerse}
          />
        </PanelCard>
      )}

      {/* Progressive Development */}
      {dev.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Progressive Development</SectionHeading>
          <DoctrineTimelineSection
            entries={dev}
            noteLabel="Develops"
            noteKey="develops"
            onNavigateVerse={onNavigateVerse}
          />
        </PanelCard>
      )}

      {/* NT Fulfillment */}
      {nt.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>New Testament Fulfillment</SectionHeading>
          <DoctrineTimelineSection
            entries={nt}
            noteLabel="Fulfills"
            noteKey="fulfills"
            onNavigateVerse={onNavigateVerse}
          />
        </PanelCard>
      )}

      {/* Formation implication */}
      {data.formation_implication && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>Formation Implication</SectionHeading>
          <p className="text-foreground leading-relaxed whitespace-pre-wrap">
            {data.formation_implication}
          </p>
        </PanelCard>
      )}

      {/* Apostolic significance */}
      {data.apostolic_significance && data.apostolic_significance.trim() && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Apostolic Significance</SectionHeading>
          <div className="rounded-lg border border-accent/30 bg-accent/[0.04] p-4">
            <p className="text-foreground leading-relaxed whitespace-pre-wrap">
              {data.apostolic_significance}
            </p>
          </div>
        </PanelCard>
      )}
    </div>
  );
}

function DoctrineTimelineSection({
  entries, noteLabel, noteKey, onNavigateVerse,
}: {
  entries: DoctrineTimelineEntry[];
  noteLabel: string;
  noteKey: "establishes" | "develops" | "fulfills";
  onNavigateVerse: (ref: string) => void;
}) {
  return (
    <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-accent/30">
      {entries.map((e, i) => (
        <div key={i} className="relative">
          <span className="absolute -left-[18px] top-1.5 h-3 w-3 rounded-full bg-accent ring-2 ring-background" />
          <div className="rounded-xl border border-border bg-card p-4 hover:border-accent/40 transition-all">
            <button
              type="button"
              onClick={() => onNavigateVerse(e.reference)}
              className="text-sm font-semibold text-accent hover:underline mb-2"
            >
              {e.reference}
            </button>
            {e.verse_text_kjv && (
              <p className="font-serif text-sm leading-relaxed text-foreground/90 mb-3 italic rounded bg-muted/30 px-3 py-2">
                "{e.verse_text_kjv}"
              </p>
            )}
            {e[noteKey] && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  {noteLabel}
                </div>
                <p className="text-sm text-foreground/80 leading-relaxed">{e[noteKey]}</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Translations Panel ─── */

function TranslationsPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: TranslationComparePayload | null;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Comparing translations…" /></PanelCard>;
  }
  if (error) {
    return (
      <PanelCard>
        <div className="flex items-start gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      </PanelCard>
    );
  }
  if (!data) {
    return <PanelCard><PanelLoading label="Preparing translation comparison…" /></PanelCard>;
  }

  const comparisons = data.comparisons ?? [];
  const diffs = data.word_differences ?? [];

  return (
    <div className="space-y-4">
      {/* Primary KJV — featured */}
      <PanelCard>
        <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>Primary Text</SectionHeading>
        <div className="rounded-xl border border-accent/30 bg-accent/[0.04] p-5">
          <div className="text-[10px] uppercase tracking-[0.2em] text-accent font-semibold mb-2">
            {data.primary?.label || "King James Version (1611)"}
          </div>
          <p className="font-serif text-xl leading-relaxed text-foreground italic">
            "{data.primary?.text || ""}"
          </p>
        </div>
      </PanelCard>

      {/* Comparison translations */}
      {comparisons.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Scale className="h-3.5 w-3.5" />}>Comparison Translations</SectionHeading>
          <div className="space-y-3">
            {comparisons.map((c, i) => (
              <div
                key={i}
                className="rounded-lg border border-border bg-card p-4 hover:border-accent/30 transition-all"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-foreground/80">{c.label}</span>
                  {c.abbreviation && (
                    <Badge variant="outline" className="text-[10px] border-accent/30 text-accent">
                      {c.abbreviation}
                    </Badge>
                  )}
                </div>
                <p className="font-serif text-base leading-relaxed text-foreground/85">
                  {c.text}
                </p>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* Word difference analysis */}
      {diffs.length > 0 && (
        <PanelCard>
          <SectionHeading icon={<Languages className="h-3.5 w-3.5" />}>Word Difference Analysis</SectionHeading>
          <div className="space-y-3">
            {diffs.map((d, i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-baseline gap-2 mb-3">
                  <span className="font-serif text-lg text-foreground">{d.kjv_word}</span>
                  <Badge variant="outline" className="text-[10px] border-accent/40 text-accent">KJV</Badge>
                  {d.original_word && (
                    <span className="ml-2 font-serif text-base text-accent">
                      {d.original_word}
                      {d.original_transliteration && (
                        <span className="ml-2 text-xs italic text-muted-foreground">
                          {d.original_transliteration}
                        </span>
                      )}
                    </span>
                  )}
                </div>

                {d.other_renderings?.length > 0 && (
                  <div className="space-y-1.5 mb-3 pl-3 border-l-2 border-border">
                    {d.other_renderings.map((r, j) => (
                      <div key={j} className="flex items-baseline gap-2 text-sm">
                        <span className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider w-12 shrink-0">
                          {r.translation}
                        </span>
                        <span className="text-foreground/80">{r.rendering}</span>
                      </div>
                    ))}
                  </div>
                )}

                {d.explanation && (
                  <div className="mb-2">
                    <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                      More accurate to original{d.more_accurate ? `: ${d.more_accurate}` : ""}
                    </div>
                    <p className="text-sm text-foreground/85 leading-relaxed">{d.explanation}</p>
                  </div>
                )}

                {d.doctrinal_impact && d.doctrinal_impact.trim() && (
                  <div className="mt-2 rounded border border-accent/30 bg-accent/[0.04] p-3">
                    <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                      Doctrinal impact
                    </div>
                    <p className="text-sm text-foreground/85 leading-relaxed">{d.doctrinal_impact}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      {/* Verdict */}
      {data.verdict && (
        <PanelCard>
          <SectionHeading icon={<Sparkles className="h-3.5 w-3.5" />}>Translation Verdict</SectionHeading>
          <div className="space-y-4">
            {data.verdict.best_preserves_meaning && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Best preserves the original meaning
                </div>
                <p className="text-foreground leading-relaxed">{data.verdict.best_preserves_meaning}</p>
              </div>
            )}
            {data.verdict.weakens_doctrine && data.verdict.weakens_doctrine.trim() && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Translations that may weaken doctrine
                </div>
                <p className="text-foreground/85 leading-relaxed">{data.verdict.weakens_doctrine}</p>
              </div>
            )}
            {data.verdict.why_kjv_preferred && (
              <div className="rounded-lg border border-accent/30 bg-accent/[0.04] p-4">
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                  Why KJV remains preferred
                </div>
                <p className="text-foreground leading-relaxed">{data.verdict.why_kjv_preferred}</p>
              </div>
            )}
          </div>
        </PanelCard>
      )}
    </div>
  );
}

/* ─── Perspectives Panel ─── */

function PerspectivesPanel({
  loading, error, data,
}: {
  loading: boolean;
  error: string | null;
  data: PerspectivesPayload | null;
}) {
  if (loading && !data) {
    return <PanelCard><PanelLoading label="Gathering historical perspectives…" /></PanelCard>;
  }
  if (error) {
    return (
      <PanelCard>
        <div className="flex items-start gap-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      </PanelCard>
    );
  }
  if (!data) {
    return <PanelCard><PanelLoading label="Preparing perspectives…" /></PanelCard>;
  }

  const hist = data.historical_church;
  const ref = data.reformation;
  const evan = data.evangelical_protestant;
  const apo = data.apostolic_analysis;

  return (
    <div className="space-y-4">
      {/* Historical Church */}
      {hist && (hist.summary || hist.fathers?.length) && (
        <PanelCard>
          <SectionHeading icon={<ScrollText className="h-3.5 w-3.5" />}>
            Historical Church Understanding
          </SectionHeading>
          {hist.summary && (
            <p className="text-foreground leading-relaxed mb-4">{hist.summary}</p>
          )}
          {hist.fathers?.length ? (
            <div className="space-y-3">
              {hist.fathers.map((f, i) => (
                <div key={i} className="rounded-lg border border-border bg-muted/20 p-4">
                  <div className="flex items-baseline justify-between gap-2 mb-1.5 flex-wrap">
                    <span className="font-serif text-base text-foreground">{f.name}</span>
                    {f.century && (
                      <Badge variant="outline" className="text-[10px] border-accent/40 text-accent">
                        {f.century}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-foreground/85 leading-relaxed">{f.view}</p>
                </div>
              ))}
            </div>
          ) : null}
        </PanelCard>
      )}

      {/* Reformation */}
      {ref && (ref.summary || ref.points?.length) && (
        <PanelCard>
          <SectionHeading icon={<BookOpen className="h-3.5 w-3.5" />}>
            Reformation Perspective
          </SectionHeading>
          {ref.summary && (
            <p className="text-foreground leading-relaxed mb-3">{ref.summary}</p>
          )}
          {ref.points?.length ? (
            <ul className="space-y-2 list-disc list-outside pl-5 marker:text-accent">
              {ref.points.map((p, i) => (
                <li key={i} className="text-foreground/90 leading-relaxed pl-1">{p}</li>
              ))}
            </ul>
          ) : null}
        </PanelCard>
      )}

      {/* Evangelical / Protestant */}
      {evan && (evan.summary || evan.agreements?.length || evan.differences_from_apostolic?.length) && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>
            Evangelical / Protestant Perspective
          </SectionHeading>
          {evan.summary && (
            <p className="text-foreground leading-relaxed mb-4">{evan.summary}</p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {evan.agreements?.length ? (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-2">
                  Where they agree
                </div>
                <ul className="space-y-1.5 list-disc list-outside pl-5 marker:text-accent/60">
                  {evan.agreements.map((a, i) => (
                    <li key={i} className="text-sm text-foreground/85 leading-relaxed pl-1">{a}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {evan.differences_from_apostolic?.length ? (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-2">
                  Where they differ
                </div>
                <ul className="space-y-1.5 list-disc list-outside pl-5 marker:text-accent/60">
                  {evan.differences_from_apostolic.map((d, i) => (
                    <li key={i} className="text-sm text-foreground/85 leading-relaxed pl-1">{d}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </PanelCard>
      )}

      {/* Apostolic Analysis — primary, highlighted */}
      {apo && (
        <div className="rounded-2xl border-2 border-accent/40 bg-gradient-to-br from-accent/[0.08] via-accent/[0.04] to-transparent p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-accent font-bold mb-4">
            <Sparkles className="h-4 w-4" />
            Apostolic / Oneness Analysis
          </div>

          {apo.interpretation && (
            <p className="font-serif text-base leading-relaxed text-foreground mb-5">
              {apo.interpretation}
            </p>
          )}

          {apo.consistency && (
            <div className="grid gap-3 sm:grid-cols-2 mb-5">
              {apo.consistency.original_language && (
                <ConsistencyCell label="Original language" text={apo.consistency.original_language} />
              )}
              {apo.consistency.historical_context && (
                <ConsistencyCell label="Historical context" text={apo.consistency.historical_context} />
              )}
              {apo.consistency.progressive_revelation && (
                <ConsistencyCell label="Progressive revelation" text={apo.consistency.progressive_revelation} />
              )}
              {apo.consistency.full_counsel && (
                <ConsistencyCell label="Full counsel of Scripture" text={apo.consistency.full_counsel} />
              )}
            </div>
          )}

          {apo.what_others_miss && (
            <div className="rounded-lg border border-accent/30 bg-background/60 p-4">
              <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
                What other perspectives miss
              </div>
              <p className="text-sm text-foreground/90 leading-relaxed">{apo.what_others_miss}</p>
            </div>
          )}
        </div>
      )}

      {/* Formation Question */}
      {data.formation_question && (
        <PanelCard>
          <SectionHeading icon={<Compass className="h-3.5 w-3.5" />}>
            Formation Question
          </SectionHeading>
          <p className="font-serif text-lg italic leading-relaxed text-foreground">
            "{data.formation_question}"
          </p>
        </PanelCard>
      )}
    </div>
  );
}

function ConsistencyCell({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">
        {label}
      </div>
      <p className="text-sm text-foreground/85 leading-relaxed">{text}</p>
    </div>
  );
}

