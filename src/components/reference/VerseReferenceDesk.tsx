import { useEffect, useRef, useState } from "react";
import { Check, Cloud, Loader2, Share } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SelectionNotePopup, useContainerSelection } from "@/components/notes/SelectionNotePopup";
import { useVerseReference } from "@/hooks/useVerseReference";
import { useAccess } from "@/hooks/useAccess";
import { PanelError, PanelLoading, niceRef } from "./shared";
import { DoctrinalPanel } from "./DoctrinalPanel";
import { WordChainPanel } from "./WordChainPanel";
import { DoctrineTimelinePanel } from "./DoctrineTimelinePanel";
import { TranslationsPanel } from "./TranslationsPanel";
import { PerspectivesPanel } from "./PerspectivesPanel";
import { Hint } from "@/components/ui/hint";
import { HINTS } from "@/lib/hints";
import { InterlinearPanel } from "./InterlinearPanel";
import { CrossRefsPanel } from "./CrossRefsPanel";
import { TopicalChainsPanel } from "./TopicalChainsPanel";
import "@/styles/app/engine.css";

/**
 * The Verse Reference desk: one verse, its words, and the eight panels.
 *
 * It used to be the body of pages/StudyTools.tsx and nothing else could show
 * it. It takes a reference now, so it opens wherever a verse already is — from
 * a word in the Bible Reader, or beside a study in the Study Engine — instead
 * of making you leave the verse to look the verse up.
 */
interface Props {
  /** The verse to show. Changing it re-opens the desk on the new verse. */
  reference: string;
  /** Fired when the reader follows a reference from inside a panel. */
  onVerseChange?: (ref: string) => void;
  /** Show the PDF export button above the panels. */
  showExport?: boolean;
}

export default function VerseReferenceDesk({ reference, onVerseChange, showExport = false }: Props) {
  const [activePanel, setActivePanel] = useState<
    "doctrinal" | "commentary" | "cross_refs" | "topical" | "word_chain" | "doctrine" | "translations" | "perspectives"
  >("doctrinal");
  const [detailOpen, setDetailOpen] = useState(false);

  // The written tabs (Doctrinal, Topical Chains, Word Chain, Doctrine, Translations,
  // Perspectives) are AI analyses on Believer and Minister. Free keeps what is looked up:
  // the Greek/Hebrew words and the cross-references.
  const { study: ai } = useAccess();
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
    exporting, exportPdf, ensurePanel, aiContextVersion,
  } = useVerseReference(reference, {
    ai,
    onNoInterlinear: () => setActivePanel(prev => (prev === "doctrinal" ? (ai ? "commentary" : "cross_refs") : prev)),
    onWordOpened: () => setDetailOpen(true),
  });

  // The parent owns the reference; follow it when it changes.
  useEffect(() => {
    if (reference && reference !== activeReference) openVerse(reference);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference]);

  // Fetch a written analysis only when its tab is open (each one costs a credit).
  useEffect(() => { void ensurePanel(activePanel); }, [activePanel, aiContextVersion, ensurePanel]);

  /** Follow a reference from inside a panel, and tell the parent. */
  const goToVerse = (ref: string) => {
    setDetailOpen(false);
    openVerse(ref);
    onVerseChange?.(ref);
  };

  const deskRef = useRef<HTMLDivElement>(null);
  const { selection, clear } = useContainerSelection(deskRef);

  const strongs = selectedWord?.strongs_number ?? null;

  // The desk carries the design's `mx` class itself: it is mounted on the Verse
  // Reference page and in a sheet over the Bible Reader, and reads the same in both.
  return (
    <div ref={deskRef} className="mx mos-desk">
      {selection && (
        <SelectionNotePopup
          selectedText={selection.text}
          position={selection.position}
          source="study_tools"
          sourceReference={verseRef}
          onClose={clear}
        />
      )}

      {error && <PanelError>{error}</PanelError>}

      {loading && !data && <PanelLoading label="Opening the verse…" />}

      {data && (
        <>
          {/* The verse */}
          <section className="mx-vhero">
            <p className="mx-label">King James Version</p>
            <h2>{verseRef}</h2>
            <p className="mx-vt">{data.verse.text_kjv}</p>
            <div className="mx-vmeta">
              {data.isFromDatabase ? (
                <>
                  <Hint {...HINTS.interlinearLoaded}><span className="mx-vtag mx-on"><Check /> Interlinear loaded</span></Hint>
                  <Hint {...HINTS.referenceTables}><span className="mx-vtag">From your reference tables</span></Hint>
                </>
              ) : (
                <Hint {...HINTS.bibleApiOnly}><span className="mx-vtag"><Cloud /> Bible API · no interlinear data yet</span></Hint>
              )}
              {showExport && (
                <Hint {...HINTS.exportPdf}>
                  <button
                    type="button"
                    className="mx-vtag"
                    onClick={exportPdf}
                    disabled={exporting}
                    aria-label="Export the loaded study tabs as a PDF"
                  >
                    {exporting
                      ? <><Loader2 className="animate-spin" /> Preparing…</>
                      : <><Share /> Export</>}
                  </button>
                </Hint>
              )}
            </div>
          </section>

          {/* Study panels — Greek/Hebrew first */}
          <Tabs value={activePanel} onValueChange={(v) => setActivePanel(v as typeof activePanel)}>
            <TabsList className="mos-ref-tabs" aria-label="Reference tabs">
              <Hint {...(data.isFromDatabase ? HINTS.tabGreekHebrew : HINTS.bibleApiOnly)} side="bottom">
                <TabsTrigger value="doctrinal" disabled={!data.isFromDatabase}>
                  Greek / Hebrew
                </TabsTrigger>
              </Hint>
              {ai && <Hint {...HINTS.tabDoctrinal} side="bottom"><TabsTrigger value="commentary">Doctrinal</TabsTrigger></Hint>}
              <Hint {...HINTS.tabCrossRefs} side="bottom"><TabsTrigger value="cross_refs">Cross References</TabsTrigger></Hint>
              {ai && <Hint {...HINTS.tabTopical} side="bottom"><TabsTrigger value="topical">Topical Chains</TabsTrigger></Hint>}
              {ai && <Hint {...HINTS.tabWordChain} side="bottom"><TabsTrigger value="word_chain">Word Chain</TabsTrigger></Hint>}
              {ai && <Hint {...HINTS.tabDoctrine} side="bottom"><TabsTrigger value="doctrine">Doctrine</TabsTrigger></Hint>}
              {ai && <Hint {...HINTS.tabTranslations} side="bottom"><TabsTrigger value="translations">Translations</TabsTrigger></Hint>}
              {ai && <Hint {...HINTS.tabPerspectives} side="bottom"><TabsTrigger value="perspectives">Perspectives</TabsTrigger></Hint>}
            </TabsList>

            {/* Greek/Hebrew word cards */}
            <TabsContent value="doctrinal" className="mos-ref-panel">
              <InterlinearPanel
                words={data.words}
                isFromDatabase={data.isFromDatabase}
                selectedWord={selectedWord}
                onWordClick={selectWord}
                lexicon={lexicon}
                onTraceWord={ai ? () => setActivePanel("word_chain") : undefined}
                onOpenWordStudy={() => setDetailOpen(true)}
              />
            </TabsContent>

            {/* Doctrinal */}
            <TabsContent value="commentary" className="mos-ref-panel">
              <DoctrinalPanel
                loading={doctrinalLoading}
                error={doctrinalError}
                data={doctrinal}
              />
            </TabsContent>

            {/* Cross references */}
            <TabsContent value="cross_refs" className="mos-ref-panel">
              <CrossRefsPanel
                verseRef={verseRef}
                crossRefs={crossRefs}
                onOpenVerse={goToVerse}
              />
            </TabsContent>

            {/* Topical chains */}
            <TabsContent value="topical" className="mos-ref-panel">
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
            <TabsContent value="word_chain" className="mos-ref-panel">
              <WordChainPanel
                loading={wordChainLoading}
                error={wordChainError}
                data={wordChain}
                onNavigateVerse={(ref) => loadVerse(ref)}
              />
            </TabsContent>

            {/* Doctrine Timeline */}
            <TabsContent value="doctrine" className="mos-ref-panel">
              <DoctrineTimelinePanel
                loading={doctrineLoading}
                error={doctrineError}
                data={doctrine}
                onNavigateVerse={(ref) => loadVerse(ref)}
              />
            </TabsContent>

            {/* Translations */}
            <TabsContent value="translations" className="mos-ref-panel">
              <TranslationsPanel
                loading={translationsLoading}
                error={translationsError}
                data={translations}
              />
            </TabsContent>

            {/* Interpretive Perspectives */}
            <TabsContent value="perspectives" className="mos-ref-panel">
              <PerspectivesPanel
                loading={perspectivesLoading}
                error={perspectivesError}
                data={perspectives}
              />
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* The word study, from the side */}
      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent side="right" className="mx mos-ref-word w-full sm:max-w-md">
          <div className="mos-ref-word-head">
            <p className="mx-label">Word study</p>
            <SheetTitle asChild><h2>{selectedWord?.english_word ?? "—"}</h2></SheetTitle>
          </div>

          <ScrollArea className="flex-1">
            <div className="mos-ref-word-body">
              {selectedWord && (
                <>
                  {/* Original language */}
                  {(selectedWord.greek_word || lexicon?.word) && (
                    <p className="mx-lex-word">{selectedWord.greek_word || lexicon?.word}</p>
                  )}
                  {selectedWord.transliteration && <p className="mx-lex-tr">{selectedWord.transliteration}</p>}
                  {strongs && (
                    <div className="mx-lex-meta">
                      <span className="mx-tagp">Strong’s {strongs}</span>
                      {/^[GH]/i.test(strongs) && <span className="mx-tagp mx-q">{/^G/i.test(strongs) ? "Greek" : "Hebrew"}</span>}
                    </div>
                  )}
                  {!selectedWord.greek_word && !strongs && (
                    <p className="mos-e-none">No original-language data loaded for this word yet.</p>
                  )}

                  {/* Lexicon */}
                  {lexicon ? (
                    <>
                      {lexicon.definition && (
                        <>
                          <p className="mx-label mos-e-sub">Definition</p>
                          <p className="mx-lex-def" style={{ marginTop: 8 }}>{lexicon.definition}</p>
                        </>
                      )}
                      {lexicon.extended_definition && (
                        <>
                          <p className="mx-label mos-e-sub">Extended</p>
                          <p className="mos-e-prose" style={{ marginTop: 8, fontSize: 14.5 }}>{lexicon.extended_definition}</p>
                        </>
                      )}
                    </>
                  ) : strongs ? (
                    <div className="mos-e-wait"><Loader2 className="animate-spin" /><span>Loading lexicon entry…</span></div>
                  ) : null}

                  {/* Related verses */}
                  {relatedVerses.length > 0 && (
                    <>
                      <p className="mx-label mos-e-sub">Related verses · same root ({relatedVerses.length})</p>
                      <div>
                        {relatedVerses.map((rv) => {
                          const ref = niceRef(rv.verse_id);
                          return (
                            <button key={rv.verse_id} type="button" className="mx-xr" onClick={() => goToVerse(ref)}>
                              <strong>{ref}</strong>
                              {rv.text && <span className="mx-q">{rv.text}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </div>
  );
}
