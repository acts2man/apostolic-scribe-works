import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search, Languages, Link2, BookOpen, Sparkles, Compass,
  Loader2, AlertTriangle, Database, Cloud, X, ArrowRight,
  GitBranch, ScrollText, Scale, Users, Download,
} from "lucide-react";
import { useVerseReference, DEFAULT_REFERENCE } from "@/hooks/useVerseReference";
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

// The panels moved to src/components/reference/ so they can be mounted outside
// this page. See docs/STUDY-FOLD-IN-PLAN.md (P2).
import type {
  DoctrinalPayload, TopicalChainsPayload, WordChainPayload,
  DoctrineTimelinePayload, TranslationComparePayload, PerspectivesPayload,
  DoctrineTimelineEntry,
} from "@/components/reference/types";
import { PanelCard, PanelLoading, SectionHeading, niceRef } from "@/components/reference/shared";
import { DoctrinalPanel } from "@/components/reference/DoctrinalPanel";
import { WordChainPanel } from "@/components/reference/WordChainPanel";
import { DoctrineTimelinePanel } from "@/components/reference/DoctrineTimelinePanel";
import { TranslationsPanel } from "@/components/reference/TranslationsPanel";
import { PerspectivesPanel } from "@/components/reference/PerspectivesPanel";
import { InterlinearPanel } from "@/components/reference/InterlinearPanel";
import { CrossRefsPanel } from "@/components/reference/CrossRefsPanel";
import { TopicalChainsPanel } from "@/components/reference/TopicalChainsPanel";



export default function StudyTools() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialRef = searchParams.get("ref")?.trim() || DEFAULT_REFERENCE;
  const [searchInput, setSearchInput] = useState(initialRef);
  const [activePanel, setActivePanel] = useState<
    "doctrinal" | "commentary" | "cross_refs" | "topical" | "word_chain" | "doctrine" | "translations" | "perspectives"
  >("doctrinal");
  const [detailOpen, setDetailOpen] = useState(false);

  // The verse itself, its six analyses and the PDF export now live in
  // useVerseReference so the desk can be mounted outside this page. What stays
  // here is page furniture: the search box, the open tab, the word sheet.
  const {
    data, loading, error, loadVerse,
    activeReference, verseRef, openVerse,
    selectedWord, lexicon, relatedVerses, crossRefs,
    selectWord,
    doctrinal, doctrinalLoading, doctrinalError,
    topical, topicalLoading, topicalError,
    wordChain, wordChainLoading, wordChainError,
    doctrine, doctrineLoading, doctrineError,
    translations, translationsLoading, translationsError,
    perspectives, perspectivesLoading, perspectivesError,
    exporting, exportPdf,
  } = useVerseReference(initialRef, {
    onNoInterlinear: () => setActivePanel(prev => (prev === "doctrinal" ? "commentary" : prev)),
    onWordOpened: () => setDetailOpen(true),
  });

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const ref = searchInput.trim();
    if (!ref) return;
    openVerse(ref);
  };

  /** Follow a reference from inside a panel: fills the search box too. */
  const goToVerse = (ref: string) => {
    setSearchInput(ref);
    setDetailOpen(false);
    openVerse(ref);
  };


  // Load cross references whenever verse changes

  const toolsContainerRef = useRef<HTMLDivElement>(null);
  const { selection: toolsSelection, clear: clearToolsSelection } = useContainerSelection(toolsContainerRef);

  // ---- Export to PDF ----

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
            onClick={exportPdf}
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
                <InterlinearPanel
                  words={data.words}
                  isFromDatabase={data.isFromDatabase}
                  selectedWord={selectedWord}
                  onWordClick={selectWord}
                />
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
                <CrossRefsPanel
                  verseRef={verseRef}
                  crossRefs={crossRefs}
                  onOpenVerse={goToVerse}
                />
              </TabsContent>

              {/* Topical chains */}
              <TabsContent value="topical" className="mt-4">
                <TopicalChainsPanel
                  verseRef={verseRef}
                  selectedWord={selectedWord}
                  topical={topical}
                  topicalLoading={topicalLoading}
                  topicalError={topicalError}
                  onOpenVerse={loadVerse}
                />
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
                                onClick={() => goToVerse(ref)}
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






/* ─── Doctrine Timeline Panel ─── */



/* ─── Translations Panel ─── */


/* ─── Perspectives Panel ─── */
