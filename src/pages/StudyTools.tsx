import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Search, Languages, Link2, BookOpen, Sparkles, Compass,
  Loader2, AlertTriangle, MousePointerClick, Database, Cloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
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

const DEFAULT_REFERENCE = "Romans 1:16";
const DEFAULT_STRONGS = "G2098"; // gospel

interface DoctrinalPayload {
  doctrinal_insight: string;
  theological_meaning: string;
  preaching_points: string[];
  topical_chains: { theme: string; summary: string; scriptures: string[] }[];
  commentary: string;
}

export default function StudyTools() {
  const [searchInput, setSearchInput] = useState(DEFAULT_REFERENCE);
  const [activeReference, setActiveReference] = useState(DEFAULT_REFERENCE);
  const { data, loading, error, loadVerse } = useInterlinear(DEFAULT_REFERENCE);

  const [selectedWord, setSelectedWord] = useState<InterlinearWord | null>(null);
  const [lexicon, setLexicon] = useState<LexiconEntry | null>(null);
  const [relatedVerses, setRelatedVerses] = useState<RelatedVerseRow[]>([]);
  const [crossRefs, setCrossRefs] = useState<{ target_verse: string; text?: string }[]>([]);
  const [doctrinal, setDoctrinal] = useState<DoctrinalPayload | null>(null);
  const [doctrinalLoading, setDoctrinalLoading] = useState(false);
  const [doctrinalError, setDoctrinalError] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<"commentary" | "cross_refs" | "doctrinal" | "topical">("doctrinal");

  // Track the current AI request so newer selections cancel older responses
  const doctrinalReqIdRef = useRef(0);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const ref = searchInput.trim();
    if (!ref) return;
    setActiveReference(ref);
    loadVerse(ref);
    // Reset selection state for the new verse
    setSelectedWord(null);
    setLexicon(null);
    setRelatedVerses([]);
    setDoctrinal(null);
    setDoctrinalError(null);
  };

  // Auto-select default word once verse loads (only on first load of default verse)
  const didAutoSelectRef = useRef(false);
  useEffect(() => {
    if (!data || didAutoSelectRef.current) return;
    if (activeReference !== DEFAULT_REFERENCE) return;
    const target = data.words.find(w => w.strongs_number === DEFAULT_STRONGS);
    if (target) {
      didAutoSelectRef.current = true;
      handleWordClick(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, activeReference]);

  // Load cross references whenever verse changes
  useEffect(() => {
    if (!data) {
      setCrossRefs([]);
      return;
    }
    fetchCrossReferences(data.verse.id).then(setCrossRefs);
  }, [data]);

  const fetchDoctrinal = useCallback(async (
    verse: { id: string; ref: string; text: string },
    word: InterlinearWord | null,
    lex: LexiconEntry | null,
    related: RelatedVerseRow[],
    xrefs: { target_verse: string }[],
  ) => {
    const reqId = ++doctrinalReqIdRef.current;
    setDoctrinalLoading(true);
    setDoctrinalError(null);
    try {
      const { data: resp, error: invokeErr } = await supabase.functions.invoke("doctrinal-insight", {
        body: {
          verse_reference: verse.ref,
          verse_text: verse.text,
          selected_word: word ? {
            english: word.english_word ?? "",
            greek: word.greek_word ?? undefined,
            transliteration: word.transliteration ?? undefined,
            strongs_number: word.strongs_number ?? undefined,
            definition: lex?.definition ?? undefined,
            extended_definition: lex?.extended_definition ?? undefined,
          } : undefined,
          related_verses: related.slice(0, 8).map(r => ({ verse_id: r.verse_id, text: r.text ?? undefined })),
          cross_references: xrefs.map(x => x.target_verse),
        },
      });
      // Only commit if this is still the most recent request
      if (reqId !== doctrinalReqIdRef.current) return;
      if (invokeErr) throw invokeErr;
      if ((resp as any)?.error) throw new Error((resp as any).error);
      setDoctrinal(resp as DoctrinalPayload);
    } catch (e) {
      if (reqId !== doctrinalReqIdRef.current) return;
      console.error("doctrinal fetch failed", e);
      setDoctrinalError(e instanceof Error ? e.message : "Failed to generate study insights");
    } finally {
      if (reqId === doctrinalReqIdRef.current) setDoctrinalLoading(false);
    }
  }, []);

  const handleWordClick = useCallback(async (word: InterlinearWord) => {
    setSelectedWord(word);
    setLexicon(null);
    setRelatedVerses([]);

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

    // Trigger doctrinal AI panel
    fetchDoctrinal(
      { id: data.verse.id, ref: formatReference(data.verse), text: data.verse.text_kjv },
      word,
      lex,
      related,
      crossRefs,
    );
  }, [data, crossRefs, fetchDoctrinal]);

  const verseRef = data ? formatReference(data.verse) : activeReference;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 space-y-6">

        {/* Header */}
        <header className="space-y-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-accent font-semibold">
            <Languages className="h-4 w-4" />
            Interlinear Study
          </div>
          <h1 className="font-serif text-3xl lg:text-4xl text-foreground">
            Study Tools
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Search any verse, tap a word to see its Greek/Hebrew root, lexical meaning,
            related passages, and a doctrinal study generated from the original-language data.
          </p>
        </header>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2">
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
            <section className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-muted/30">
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
              <div className="p-6 space-y-5">
                <p className="font-serif text-xl leading-relaxed text-foreground">
                  {data.verse.text_kjv}
                </p>

                {/* Interlinear word strip */}
                <div className="border-t border-border pt-5">
                  <div className="flex items-center gap-2 mb-3">
                    <MousePointerClick className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                      Tap a word to study it
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {data.words.map((w) => {
                      const isSelected = selectedWord?.position === w.position;
                      const hasStrongs = !!w.strongs_number;
                      return (
                        <button
                          key={w.position}
                          onClick={() => handleWordClick(w)}
                          disabled={!hasStrongs && !data.isFromDatabase}
                          className={cn(
                            "group relative px-2.5 py-1.5 rounded-md text-sm transition-all border",
                            isSelected
                              ? "bg-accent text-accent-foreground border-accent shadow-sm"
                              : hasStrongs
                                ? "bg-card hover:bg-accent/10 border-border hover:border-accent/40"
                                : "bg-muted/30 border-transparent text-muted-foreground cursor-default",
                          )}
                          title={hasStrongs ? `${w.greek_word} · ${w.transliteration} · ${w.strongs_number}` : undefined}
                        >
                          <span className="font-medium">{w.english_word}</span>
                          {hasStrongs && (
                            <span className={cn(
                              "ml-1.5 text-[10px] font-mono opacity-60",
                              isSelected ? "text-accent-foreground" : "text-muted-foreground",
                            )}>
                              {w.strongs_number}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Selected word card */}
            {selectedWord && (
              <section className="rounded-2xl border border-accent/30 bg-accent/5 p-6 space-y-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.18em] text-accent font-semibold mb-1">
                      Word Study
                    </div>
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <span className="font-serif text-2xl text-foreground">
                        {selectedWord.english_word}
                      </span>
                      {selectedWord.greek_word && (
                        <span className="font-serif text-xl text-accent">
                          {selectedWord.greek_word}
                        </span>
                      )}
                      {selectedWord.transliteration && (
                        <span className="text-sm italic text-muted-foreground">
                          {selectedWord.transliteration}
                        </span>
                      )}
                    </div>
                  </div>
                  {selectedWord.strongs_number && (
                    <Badge variant="outline" className="font-mono text-xs">
                      Strong's {selectedWord.strongs_number}
                    </Badge>
                  )}
                </div>

                {lexicon ? (
                  <div className="space-y-3 pt-2 border-t border-accent/20">
                    {lexicon.definition && (
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                          Definition
                        </div>
                        <p className="text-base font-medium text-foreground">{lexicon.definition}</p>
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
                  <p className="text-sm text-muted-foreground italic">
                    No lexicon entry loaded for {selectedWord.strongs_number} yet.
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No Strong's data for this word yet — interlinear data hasn't been imported for this verse.
                  </p>
                )}

                {relatedVerses.length > 0 && (
                  <div className="pt-3 border-t border-accent/20">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
                      Related verses ({relatedVerses.length}) — same root word
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-2">
                      {relatedVerses.map((rv) => (
                        <button
                          key={rv.verse_id}
                          onClick={() => {
                            const niceRef = rv.verse_id.replace(/_/g, " ").replace(/ (\d+) (\d+)$/, " $1:$2");
                            setSearchInput(niceRef);
                            setActiveReference(niceRef);
                            loadVerse(niceRef);
                            setSelectedWord(null);
                            setLexicon(null);
                            setRelatedVerses([]);
                          }}
                          className="w-full text-left rounded-md px-3 py-2 text-sm hover:bg-accent/10 transition-colors group"
                        >
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono text-xs text-accent shrink-0">
                              {rv.verse_id.replace(/_/g, " ").replace(/ (\d+) (\d+)$/, " $1:$2")}
                            </span>
                            {rv.text && (
                              <span className="text-foreground/70 line-clamp-1 group-hover:text-foreground">
                                "{rv.text}"
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Study panels */}
            <Tabs value={activePanel} onValueChange={(v) => setActivePanel(v as typeof activePanel)}>
              <TabsList className="bg-card border border-border">
                <TabsTrigger value="doctrinal" className="gap-2">
                  <Sparkles className="h-3.5 w-3.5" /> Doctrinal
                </TabsTrigger>
                <TabsTrigger value="commentary" className="gap-2">
                  <BookOpen className="h-3.5 w-3.5" /> Commentary
                </TabsTrigger>
                <TabsTrigger value="cross_refs" className="gap-2">
                  <Link2 className="h-3.5 w-3.5" /> Cross References
                </TabsTrigger>
                <TabsTrigger value="topical" className="gap-2">
                  <Compass className="h-3.5 w-3.5" /> Topical Chains
                </TabsTrigger>
              </TabsList>

              <TabsContent value="doctrinal" className="mt-4">
                <DoctrinalPanel
                  loading={doctrinalLoading}
                  error={doctrinalError}
                  data={doctrinal}
                  hasSelection={!!selectedWord}
                />
              </TabsContent>

              <TabsContent value="commentary" className="mt-4">
                <PanelCard>
                  {doctrinalLoading && !doctrinal ? (
                    <PanelLoading label="Building commentary…" />
                  ) : doctrinal?.commentary ? (
                    <div className="prose prose-sm max-w-none text-foreground">
                      <p className="whitespace-pre-wrap leading-relaxed">{doctrinal.commentary}</p>
                    </div>
                  ) : (
                    <PanelEmpty>Tap a word to generate commentary for this verse.</PanelEmpty>
                  )}
                </PanelCard>
              </TabsContent>

              <TabsContent value="cross_refs" className="mt-4">
                <PanelCard>
                  {crossRefs.length === 0 ? (
                    <PanelEmpty>No cross references loaded for this verse yet.</PanelEmpty>
                  ) : (
                    <div className="space-y-2">
                      {crossRefs.map((xr) => {
                        const niceRef = xr.target_verse.replace(/_/g, " ").replace(/ (\d+) (\d+)$/, " $1:$2");
                        return (
                          <button
                            key={xr.target_verse}
                            onClick={() => {
                              setSearchInput(niceRef);
                              setActiveReference(niceRef);
                              loadVerse(niceRef);
                              setSelectedWord(null);
                            }}
                            className="w-full text-left rounded-lg border border-border bg-card hover:bg-accent/5 hover:border-accent/30 px-4 py-3 transition-colors group"
                          >
                            <div className="text-xs font-semibold text-accent mb-1">{niceRef}</div>
                            {xr.text && (
                              <p className="text-sm text-foreground/80 leading-relaxed group-hover:text-foreground">
                                {xr.text}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </PanelCard>
              </TabsContent>

              <TabsContent value="topical" className="mt-4">
                <PanelCard>
                  {doctrinalLoading && !doctrinal ? (
                    <PanelLoading label="Mapping topical chains…" />
                  ) : doctrinal?.topical_chains?.length ? (
                    <div className="space-y-4">
                      {doctrinal.topical_chains.map((chain, i) => (
                        <div key={i} className="rounded-lg border border-border bg-muted/20 p-4">
                          <div className="font-serif text-base text-foreground mb-1">{chain.theme}</div>
                          <p className="text-sm text-muted-foreground mb-3">{chain.summary}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {chain.scriptures.map((s, j) => (
                              <Badge key={j} variant="outline" className="text-xs font-mono">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <PanelEmpty>Tap a word to generate topical chains for this verse.</PanelEmpty>
                  )}
                </PanelCard>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── Sub-components ─── */

function PanelCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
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

function PanelEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-center py-8 text-sm text-muted-foreground italic">
      {children}
    </div>
  );
}

function DoctrinalPanel({
  loading, error, data, hasSelection,
}: {
  loading: boolean;
  error: string | null;
  data: DoctrinalPayload | null;
  hasSelection: boolean;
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
    return (
      <PanelCard>
        <PanelEmpty>
          {hasSelection ? "Generating insight…" : "Tap a word above to generate a doctrinal study."}
        </PanelEmpty>
      </PanelCard>
    );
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
