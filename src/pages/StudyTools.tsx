import { useState, useEffect, useRef, useCallback } from "react";
import {
  BookMarked, Languages, Link2, Map, Cross, BookOpen,
  ChevronDown, ChevronUp, Save,
  StickyNote, MessageSquare, Search,
  Loader2, RefreshCw, AlertTriangle, RotateCcw, Eye, Compass, Shield,
  Sparkles, ArrowRight, MousePointerClick,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useStudyEngine, type StudyMode, type OutputStyle, type TabName, type TabStatus } from "@/hooks/useStudyEngine";
import { studyToolsVerses, type WordStudyEntry } from "@/data/studyToolsData";
import { cn } from "@/lib/utils";

/* ═══════════════════════════════════════════ */
/* CONSTANTS & HELPERS                         */
/* ═══════════════════════════════════════════ */

const DEFAULT_VERSE = "John 3:5";
const DEFAULT_DATA = studyToolsVerses[DEFAULT_VERSE];

const TRANSLATIONS = [
  { value: "KJV", label: "KJV", available: true },
  { value: "NKJV", label: "NKJV", available: false },
  { value: "ESV", label: "ESV", available: false },
  { value: "NIV", label: "NIV", available: false },
  { value: "NLT", label: "NLT", available: false },
  { value: "AMP", label: "AMP", available: false },
];

const TAB_LOADING_MESSAGES: Record<TabName, string[]> = {
  commentary: ["Analyzing passage…", "Building context…", "Generating commentary…"],
  greek_hebrew: ["Identifying key terms…", "Running lexical analysis…", "Building word studies…"],
  cross_references: ["Scanning scripture…", "Finding connections…", "Gathering cross references…"],
  doctrinal: ["Analyzing doctrine…", "Building theological connections…", "Generating doctrinal insights…"],
  topical_chains: ["Mapping themes…", "Building progressions…", "Creating topical chains…"],
};

/* ═══════════════════════════════════════════ */
/* REUSABLE COMPONENTS                         */
/* ═══════════════════════════════════════════ */

function TabLoadingSkeleton({ tab }: { tab: TabName }) {
  const messages = TAB_LOADING_MESSAGES[tab];
  const [msgIdx, setMsgIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setMsgIdx(i => (i + 1) % messages.length), 2500);
    return () => clearInterval(t);
  }, [messages.length]);

  return (
    <div className="space-y-6 py-8 animate-fade-in">
      <div className="flex flex-col items-center gap-3 py-6">
        <Loader2 className="h-8 w-8 text-accent animate-spin" />
        <p className="text-sm text-accent font-semibold tracking-wide">{messages[msgIdx]}</p>
        <div className="w-36 h-1 bg-muted rounded-full overflow-hidden mt-1">
          <div className="h-full bg-accent/50 rounded-full animate-pulse" style={{ width: `${((msgIdx + 1) / messages.length) * 100}%` }} />
        </div>
      </div>
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="bg-card rounded-2xl border border-border/50 p-6 shadow-sm space-y-3">
          <div className="h-5 w-48 rounded bg-muted animate-pulse" />
          <div className="h-4 w-full rounded bg-muted/60 animate-pulse" />
          <div className="h-4 w-3/4 rounded bg-muted/40 animate-pulse" />
        </div>
      ))}
    </div>
  );
}

function TabErrorState({ tab, error, onRetry }: { tab: TabName; error: string; onRetry: () => void }) {
  const labels: Record<TabName, string> = {
    commentary: "Commentary",
    greek_hebrew: "Greek / Hebrew",
    cross_references: "Cross References",
    doctrinal: "Doctrinal Insights",
    topical_chains: "Topical Chains",
  };
  return (
    <div className="text-center py-12 space-y-4">
      <AlertTriangle className="h-8 w-8 text-destructive/50 mx-auto" />
      <p className="text-sm text-muted-foreground">Unable to generate {labels[tab]}.</p>
      <p className="text-xs text-muted-foreground/70">{error}</p>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
        <RotateCcw className="h-3.5 w-3.5" /> Retry
      </Button>
    </div>
  );
}

function CollapsibleSection({ title, icon, children, defaultOpen = true }: {
  title: string; icon?: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-card rounded-2xl border border-border/50 shadow-sm transition-shadow hover:shadow-md overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-5 text-left">
        <div className="flex items-center gap-2.5">
          {icon && <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">{icon}</div>}
          <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>
      {open && <div className="px-5 pb-5 pt-0">{children}</div>}
    </div>
  );
}

function TextBlock({ text, className = "" }: { text: string | undefined | null; className?: string }) {
  if (!text) return null;
  return (
    <div className={className}>
      {text.split("\n\n").map((p, i) => (
        <p key={i} className="text-foreground/85 leading-relaxed text-[15px] mb-3 last:mb-0">{p}</p>
      ))}
    </div>
  );
}

function LabeledField({ label, value }: { label: string; value: string | undefined | null }) {
  if (!value) return null;
  return (
    <div className="space-y-1">
      <span className="text-[11px] uppercase tracking-wider text-accent font-semibold">{label}</span>
      <p className="text-foreground/85 leading-relaxed text-[15px]">{value}</p>
    </div>
  );
}

function EmptyTab({ message }: { message: string }) {
  return (
    <div className="text-center py-12 space-y-3">
      <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function TabStatusDot({ status }: { status: TabStatus }) {
  if (status === "loading") return <Loader2 className="h-3 w-3 animate-spin text-accent" />;
  if (status === "error") return <AlertTriangle className="h-3 w-3 text-destructive" />;
  if (status === "loaded") return <div className="h-2 w-2 rounded-full bg-accent" />;
  return null;
}

/* ═══════════════════════════════════════════ */
/* INTERLINEAR WORD BAR                        */
/* ═══════════════════════════════════════════ */

function InterlinearWordBar({ words, selectedWord, onSelectWord }: {
  words: WordStudyEntry[];
  selectedWord: string | null;
  onSelectWord: (english: string) => void;
}) {
  return (
    <div className="bg-card/50 rounded-2xl border border-border/40 p-4 md:p-5">
      <div className="flex items-center gap-2 mb-4">
        <Languages className="h-4 w-4 text-accent" />
        <span className="text-[11px] font-display font-semibold uppercase tracking-[0.15em] text-muted-foreground/70">Interlinear View</span>
        <span className="text-[10px] text-muted-foreground/50 ml-auto">Click a word to explore</span>
      </div>
      <div className="flex flex-wrap gap-2 md:gap-3">
        {words.map((w) => {
          const isSelected = selectedWord === w.english;
          return (
            <button
              key={w.english}
              onClick={() => onSelectWord(w.english)}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-2.5 rounded-xl border transition-all duration-200 min-w-[80px]",
                isSelected
                  ? "bg-accent/10 border-accent/30 shadow-md shadow-accent/10 scale-105"
                  : "bg-card/60 border-border/30 hover:bg-accent/5 hover:border-accent/20 hover:shadow-sm"
              )}
            >
              <span className={cn(
                "text-sm font-semibold",
                isSelected ? "text-accent" : "text-foreground"
              )}>{w.english}</span>
              <span className={cn(
                "text-base font-bold",
                isSelected ? "text-accent" : "text-foreground/80",
                w.language === "Greek" ? "font-serif" : ""
              )}>{w.original}</span>
              <span className="text-[10px] text-muted-foreground italic">{w.transliteration}</span>
              <span className={cn(
                "text-[9px] uppercase tracking-wider font-medium px-1.5 py-0.5 rounded-full mt-0.5",
                isSelected ? "bg-accent/15 text-accent" : "bg-muted/50 text-muted-foreground/60"
              )}>{w.language}</span>
            </button>
          );
        })}
      </div>
      {selectedWord && (
        <div className="mt-3 flex items-center gap-2 text-xs text-accent/70">
          <MousePointerClick className="h-3 w-3" />
          <span>Showing full study for "<strong>{selectedWord}</strong>" below</span>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/* STATIC TAB RENDERERS (for default data)     */
/* ═══════════════════════════════════════════ */

function StaticCommentaryTab({ data }: { data: typeof DEFAULT_DATA.commentary }) {
  return (
    <div className="space-y-4">
      {data.map((section, i) => (
        <CollapsibleSection
          key={i}
          title={section.title}
          icon={<BookOpen className="h-4 w-4 text-accent" />}
          defaultOpen={i < 2}
        >
          <TextBlock text={section.content} />
        </CollapsibleSection>
      ))}
    </div>
  );
}

function StaticGreekHebrewTab({ data, selectedWord, onSelectWord }: {
  data: WordStudyEntry[];
  selectedWord: string | null;
  onSelectWord: (w: string) => void;
}) {
  const filteredData = selectedWord
    ? data.filter(w => w.english === selectedWord)
    : data;

  return (
    <div className="space-y-4">
      <InterlinearWordBar words={data} selectedWord={selectedWord} onSelectWord={onSelectWord} />

      <CollapsibleSection
        title={selectedWord ? `Word Study: ${selectedWord}` : `Key Terms (${data.length})`}
        icon={<Languages className="h-4 w-4 text-accent" />}
      >
        <div className="space-y-4">
          {filteredData.map((t, i) => (
            <div key={i} className="bg-muted/30 rounded-xl p-5 space-y-3 border-l-2 border-accent/30">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="font-bold text-foreground text-lg">{t.english}</span>
                <span className="text-accent font-bold text-xl font-serif">{t.original}</span>
                <span className="text-muted-foreground italic text-sm">({t.transliteration})</span>
                <span className="text-[10px] uppercase bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">{t.language}</span>
              </div>
              <div className="text-[10px] text-muted-foreground/70 uppercase tracking-wider">
                Pronunciation: <span className="text-foreground/70 normal-case">{t.pronunciation}</span>
              </div>
              <LabeledField label="Lexical Meaning" value={t.lexicalMeaning} />
              <LabeledField label="Contextual Meaning" value={t.contextualMeaning} />
              <LabeledField label="Why This Word Matters" value={t.whyItMatters} />
              <div className="bg-accent/5 rounded-lg p-3 mt-1">
                <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Deeper Insight</span>
                <p className="text-sm text-foreground/80 mt-1 leading-relaxed">{t.deeperInsight}</p>
              </div>
            </div>
          ))}
        </div>
      </CollapsibleSection>
    </div>
  );
}

function StaticCrossReferencesTab({ data }: { data: typeof DEFAULT_DATA.crossRefGroups }) {
  return (
    <div className="space-y-4">
      {data.map((group, gi) => (
        <CollapsibleSection
          key={gi}
          title={`${group.title} (${group.refs.length})`}
          icon={<Link2 className="h-4 w-4 text-accent" />}
          defaultOpen={gi < 2}
        >
          <div className="space-y-3">
            {group.refs.map((r, i) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-2 border-l-2 border-accent/30">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-accent">{r.ref}</span>
                  <span className={cn(
                    "text-[9px] uppercase px-1.5 py-0.5 rounded-full font-medium",
                    r.category === "fulfillment" ? "bg-green-500/10 text-green-400" :
                    r.category === "prophecy" ? "bg-purple-500/10 text-purple-400" :
                    r.category === "manifestation" ? "bg-amber-500/10 text-amber-400" :
                    "bg-accent/10 text-accent"
                  )}>{r.category}</span>
                </div>
                <p className="text-sm italic text-muted-foreground leading-relaxed">"{r.text}"</p>
                <p className="text-foreground/85 text-[15px] leading-relaxed">{r.relevance}</p>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      ))}
    </div>
  );
}

function StaticDoctrinalTab({ data }: { data: typeof DEFAULT_DATA.doctrinalSections }) {
  return (
    <div className="space-y-4">
      {data.map((section, i) => (
        <CollapsibleSection
          key={i}
          title={section.title}
          icon={<Cross className="h-4 w-4 text-accent" />}
          defaultOpen={i < 3}
        >
          <TextBlock text={section.content} />
        </CollapsibleSection>
      ))}
    </div>
  );
}

function StaticTopicalChainsTab({ data }: { data: typeof DEFAULT_DATA.topicalChains }) {
  return (
    <div className="space-y-4">
      {data.map((chain, i) => (
        <CollapsibleSection
          key={i}
          title={chain.title}
          icon={<Map className="h-4 w-4 text-accent" />}
          defaultOpen={i < 2}
        >
          <div className="space-y-3">
            <div className="space-y-2">
              {chain.verses.map((v, j) => (
                <div key={j} className="flex items-start gap-2.5">
                  <span className="text-accent font-bold text-sm mt-0.5 shrink-0 w-5 text-right">{j + 1}.</span>
                  <div>
                    <span className="text-sm font-semibold text-accent">{v.ref}</span>
                    <p className="text-sm text-foreground/80 italic">"{v.text}"</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-accent/5 rounded-lg p-3">
              <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Progression</span>
              <p className="text-sm text-foreground/80 mt-1 leading-relaxed">{chain.progression}</p>
            </div>
            <LabeledField label="Why This Matters" value={chain.whyItMatters} />
            <div className="bg-muted/30 rounded-lg p-3">
              <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Takeaway</span>
              <p className="text-sm text-foreground/85 mt-1 leading-relaxed font-medium">{chain.takeaway}</p>
            </div>
          </div>
        </CollapsibleSection>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/* AI-GENERATED TAB RENDERERS                  */
/* ═══════════════════════════════════════════ */

function AICommentaryTab({ data }: { data: any }) {
  if (!data || data.error) return <EmptyTab message={data?.error || "No commentary generated."} />;
  return (
    <div className="space-y-4">
      {data.overview && (
        <CollapsibleSection title="Overview" icon={<BookOpen className="h-4 w-4 text-accent" />}>
          <TextBlock text={data.overview} />
        </CollapsibleSection>
      )}
      {data.big_picture_summary && (
        <CollapsibleSection title="Big Picture Summary" icon={<Eye className="h-4 w-4 text-accent" />}>
          <TextBlock text={data.big_picture_summary} />
        </CollapsibleSection>
      )}
      {data.verse_by_verse?.length > 0 && (
        <CollapsibleSection title="Verse-by-Verse Commentary" icon={<BookOpen className="h-4 w-4 text-accent" />}>
          <div className="space-y-4">
            {data.verse_by_verse.map((v: any, i: number) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-2 border-l-2 border-accent/30">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold text-accent">{v.reference}</span>
                  {v.text && <span className="text-sm italic text-muted-foreground">"{v.text}"</span>}
                </div>
                <p className="text-foreground/85 leading-relaxed text-[15px]">{v.commentary}</p>
                {v.key_insight && (
                  <div className="bg-accent/5 rounded-lg p-2.5 mt-1">
                    <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Key Insight</span>
                    <p className="text-sm text-foreground/80 mt-0.5">{v.key_insight}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
      <CollapsibleSection title="Governing Truth & Revelation" icon={<Compass className="h-4 w-4 text-accent" />}>
        <div className="space-y-4">
          <LabeledField label="Governing Truth" value={data.governing_truth} />
          <LabeledField label="Deepest Tension" value={data.deepest_tension} />
          <LabeledField label="What God Reveals" value={data.what_god_reveals} />
          <LabeledField label="Formation Purpose" value={data.formation_purpose} />
          <LabeledField label="What Shallow Readings Miss" value={data.what_shallow_readings_miss} />
          <LabeledField label="Deeper Insight" value={data.deeper_insight} />
        </div>
      </CollapsibleSection>
    </div>
  );
}

function AIGreekHebrewTab({ data }: { data: any }) {
  if (!data || data.error) return <EmptyTab message={data?.error || "No language analysis generated."} />;
  return (
    <div className="space-y-4">
      {data.key_terms?.length > 0 && (
        <CollapsibleSection title={`Key Terms (${data.key_terms.length})`} icon={<Languages className="h-4 w-4 text-accent" />}>
          <div className="space-y-3">
            {data.key_terms.map((t: any, i: number) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-2 border-l-2 border-accent/30">
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="font-bold text-foreground text-lg">{t.term}</span>
                  <span className="text-accent font-semibold">{t.original}</span>
                  {t.transliteration && <span className="text-muted-foreground italic text-sm">({t.transliteration})</span>}
                  {t.language && <span className="text-[10px] uppercase bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">{t.language}</span>}
                  {t.strongs && <span className="text-[10px] text-muted-foreground">Strong's: {t.strongs}</span>}
                </div>
                <LabeledField label="Lexical Range" value={t.lexical_range} />
                <LabeledField label="Contextual Meaning" value={t.contextual_meaning} />
                <LabeledField label="Theological Weight" value={t.theological_weight} />
                {t.related_words && <LabeledField label="Related Words" value={t.related_words} />}
                <LabeledField label="Why This Word Matters" value={t.why_this_word_matters} />
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
      {data.original_language_reveals && (
        <CollapsibleSection title="What the Original Language Reveals" icon={<Languages className="h-4 w-4 text-accent" />}>
          <TextBlock text={data.original_language_reveals} />
        </CollapsibleSection>
      )}
    </div>
  );
}

function AICrossReferencesTab({ data }: { data: any }) {
  if (!data || data.error) return <EmptyTab message={data?.error || "No cross references generated."} />;
  return (
    <div className="space-y-4">
      {data.primary_references?.length > 0 && (
        <CollapsibleSection title={`Primary References (${data.primary_references.length})`} icon={<Link2 className="h-4 w-4 text-accent" />}>
          <div className="space-y-3">
            {data.primary_references.map((r: any, i: number) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-1.5 border-l-2 border-accent/30">
                <span className="text-sm font-bold text-accent">{r.reference}</span>
                {r.text_snippet && <p className="text-sm italic text-muted-foreground">"{r.text_snippet}"</p>}
                <p className="text-foreground/85 text-[15px]">{r.connection}</p>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
      {data.thematic_parallels?.length > 0 && (
        <CollapsibleSection title="Thematic Parallels" icon={<Map className="h-4 w-4 text-accent" />} defaultOpen={false}>
          <div className="space-y-3">
            {data.thematic_parallels.map((p: any, i: number) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-1.5">
                <span className="text-sm font-bold text-accent">{p.reference}</span>
                <LabeledField label="Shared Theme" value={p.shared_theme} />
                <LabeledField label="How It Develops" value={p.how_it_develops} />
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
      {data.progressive_revelation && (
        <CollapsibleSection title="Progressive Revelation" icon={<Compass className="h-4 w-4 text-accent" />}>
          <TextBlock text={data.progressive_revelation} />
        </CollapsibleSection>
      )}
    </div>
  );
}

function AIDoctrinalTab({ data }: { data: any }) {
  if (!data || data.error) return <EmptyTab message={data?.error || "No doctrinal insights generated."} />;
  return (
    <div className="space-y-4">
      <CollapsibleSection title="Doctrinal Center" icon={<Cross className="h-4 w-4 text-accent" />}>
        <div className="space-y-4">
          <LabeledField label="Core Doctrine" value={data.doctrinal_center} />
          <LabeledField label="What This Teaches About God" value={data.what_this_teaches_about_god} />
          <LabeledField label="What This Teaches About Man" value={data.what_this_teaches_about_man} />
        </div>
      </CollapsibleSection>
      {data.doctrinal_connections?.length > 0 && (
        <CollapsibleSection title="Doctrinal Connections" icon={<Link2 className="h-4 w-4 text-accent" />}>
          <div className="space-y-3">
            {data.doctrinal_connections.map((d: any, i: number) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-1.5 border-l-2 border-accent/30">
                <span className="text-sm font-bold text-foreground">{d.doctrine}</span>
                <p className="text-foreground/85 text-[15px]">{d.how_connected}</p>
                {d.supporting_scripture && <span className="text-xs text-accent">{d.supporting_scripture}</span>}
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
      {data.common_doctrinal_errors && (
        <CollapsibleSection title="Common Doctrinal Errors" icon={<AlertTriangle className="h-4 w-4 text-accent" />}>
          <TextBlock text={data.common_doctrinal_errors} />
        </CollapsibleSection>
      )}
      {data.apostolic_distinctives && (
        <CollapsibleSection title="Apostolic Distinctives" icon={<Shield className="h-4 w-4 text-accent" />}>
          <TextBlock text={data.apostolic_distinctives} />
        </CollapsibleSection>
      )}
      {data.preaching_angles?.length > 0 && (
        <CollapsibleSection title="Preaching Angles" icon={<MessageSquare className="h-4 w-4 text-accent" />} defaultOpen={false}>
          <div className="space-y-2">
            {data.preaching_angles.map((a: string, i: number) => (
              <div key={i} className="flex items-start gap-2">
                <span className="text-accent font-bold text-sm mt-0.5">→</span>
                <p className="text-foreground/85 text-[15px]">{a}</p>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
    </div>
  );
}

function AITopicalChainsTab({ data }: { data: any }) {
  if (!data || data.error) return <EmptyTab message={data?.error || "No topical chains generated."} />;
  return (
    <div className="space-y-4">
      {data.primary_theme && (
        <CollapsibleSection title="Primary Theme" icon={<Map className="h-4 w-4 text-accent" />}>
          <TextBlock text={data.primary_theme} />
        </CollapsibleSection>
      )}
      {data.theme_chains?.length > 0 && (
        <CollapsibleSection title={`Theme Chains (${data.theme_chains.length})`} icon={<Link2 className="h-4 w-4 text-accent" />}>
          <div className="space-y-4">
            {data.theme_chains.map((tc: any, i: number) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-3 border-l-2 border-accent/30">
                <span className="font-bold text-foreground text-base">{tc.theme}</span>
                {tc.chain?.length > 0 && (
                  <div className="space-y-2 ml-2">
                    {tc.chain.map((link: any, j: number) => (
                      <div key={j} className="flex items-start gap-2">
                        <span className="text-accent font-bold text-sm mt-0.5 shrink-0">{j + 1}.</span>
                        <div>
                          <span className="text-sm font-semibold text-accent">{link.reference}</span>
                          <p className="text-sm text-foreground/80">{link.contribution}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {tc.progression && (
                  <div className="bg-accent/5 rounded-lg p-2.5 mt-1">
                    <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Progression</span>
                    <p className="text-sm text-foreground/80 mt-0.5">{tc.progression}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
      {data.message_directions?.length > 0 && (
        <CollapsibleSection title="Message Directions" icon={<MessageSquare className="h-4 w-4 text-accent" />} defaultOpen={false}>
          <div className="space-y-3">
            {data.message_directions.map((md: any, i: number) => (
              <div key={i} className="bg-muted/30 rounded-xl p-4 space-y-1.5">
                <span className="text-sm font-bold text-foreground">{md.direction}</span>
                <p className="text-foreground/85 text-sm">{md.angle}</p>
                <span className="text-xs text-accent">{md.key_scripture}</span>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════ */
/* MAIN PAGE                                   */
/* ═══════════════════════════════════════════ */

export default function StudyTools() {
  const navigate = useNavigate();
  const [verseInput, setVerseInput] = useState("");
  const [activeVerse, setActiveVerse] = useState("");
  const [translation, setTranslation] = useState("KJV");
  const [activeTab, setActiveTab] = useState<string>("commentary");
  const [studyMode] = useState<StudyMode>("verse");
  const [outputStyle] = useState<OutputStyle>("deep");
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const prevVerseRef = useRef("");

  const {
    isStudying, tabStates, hasResults, resultTitle,
    runStudy, retryTab, saveStudy, clearResults,
  } = useStudyEngine();

  // Determine if we're showing AI-generated results or default static data
  const isShowingAIResults = hasResults || isStudying;
  const isShowingDefault = !isShowingAIResults;

  // Current display reference
  const displayReference = activeVerse || DEFAULT_VERSE;
  const displayText = isShowingDefault ? DEFAULT_DATA.text : "";

  const triggerStudy = async (verse: string) => {
    if (!verse.trim()) return;
    clearResults();
    setActiveTab("commentary");
    setSelectedWord(null);
    await runStudy(verse, studyMode, outputStyle);
  };

  const handleVerseSearch = () => {
    const trimmed = verseInput.trim();
    if (!trimmed) return;
    if (trimmed === activeVerse) {
      triggerStudy(trimmed);
      return;
    }
    setActiveVerse(trimmed);
  };

  useEffect(() => {
    if (activeVerse && activeVerse !== prevVerseRef.current) {
      prevVerseRef.current = activeVerse;
      triggerStudy(activeVerse);
    }
  }, [activeVerse]);

  const handleSave = async () => {
    if (!hasResults) return;
    await saveStudy(activeVerse, studyMode, outputStyle);
  };

  const handleBuildMessage = () => {
    if (!hasResults && !isShowingDefault) return;
    if (isShowingDefault) {
      navigate("/sermons", {
        state: {
          fromStudy: {
            scripture: DEFAULT_VERSE,
            title: `Message from ${DEFAULT_VERSE}`,
            big_picture_summary: DEFAULT_DATA.commentary[0]?.content?.slice(0, 500),
          },
        },
      });
      return;
    }
    navigate("/sermons", {
      state: {
        fromStudy: {
          scripture: activeVerse,
          title: `Message from ${activeVerse}`,
          big_picture_summary: tabStates.commentary.data?.big_picture_summary || tabStates.commentary.data?.overview,
          governing_truth: tabStates.commentary.data?.governing_truth,
          deepest_tension: tabStates.commentary.data?.deepest_tension,
          god_revealing: tabStates.commentary.data?.what_god_reveals,
        },
      },
    });
  };

  const handleRetryTab = (tab: TabName) => {
    retryTab(tab, activeVerse, studyMode, outputStyle);
  };

  const handleWordSelect = useCallback((word: string) => {
    setSelectedWord(prev => prev === word ? null : word);
    if (activeTab !== "greek") setActiveTab("greek");
  }, [activeTab]);

  // Render tab content: AI or static
  const renderTabContent = (tab: TabName, staticRenderer: React.ReactNode, aiRenderer: (data: any) => React.ReactNode) => {
    if (isShowingDefault) return staticRenderer;
    const state = tabStates[tab];
    if (state.status === "loading") return <TabLoadingSkeleton tab={tab} />;
    if (state.status === "error") return <TabErrorState tab={tab} error={state.error || "Unknown error"} onRetry={() => handleRetryTab(tab)} />;
    if (state.status === "loaded" && state.data) return aiRenderer(state.data);
    return <EmptyTab message="No content yet." />;
  };

  const showTabs = isShowingDefault || hasResults || Object.values(tabStates).some(s => s.status === "loading");

  const tabStatusFor = (tab: TabName): TabStatus => {
    if (isShowingDefault) return "loaded";
    return tabStates[tab].status;
  };

  return (
    <div className="max-w-[1100px] mx-auto space-y-6 pb-12">
      {/* ═══ HEADER ═══ */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
            <BookMarked className="h-7 w-7 text-accent" /> Study Tools
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Multi-engine scripture study with doctrinal integrity and interlinear analysis.
          </p>
        </div>
        {isShowingDefault && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground/60">
            <Sparkles className="h-3.5 w-3.5 text-accent/50" />
            <span>Showing featured study — search any verse to begin a new study</span>
          </div>
        )}
      </div>

      {/* ═══ SEARCH + CONTROLS ═══ */}
      <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex gap-2">
            <Input
              value={verseInput}
              onChange={e => setVerseInput(e.target.value)}
              placeholder="Enter verse or passage... e.g. John 3:5, Acts 2:38, Romans 8:1-4"
              onKeyDown={e => e.key === "Enter" && handleVerseSearch()}
              className="flex-1"
            />
            <Button
              onClick={handleVerseSearch}
              size="sm"
              disabled={isStudying}
              className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
            >
              {isStudying ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Search className="h-4 w-4 mr-1.5" />}
              Study
            </Button>
          </div>
          <Select value={translation} onValueChange={setTranslation}>
            <SelectTrigger className="w-[140px] shrink-0"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TRANSLATIONS.map(t => (
                <SelectItem key={t.value} value={t.value} disabled={!t.available}>
                  {t.label} {!t.available && <span className="text-muted-foreground/50 ml-1">(Coming)</span>}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          {hasResults && !isStudying && (
            <>
              <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
                <Save className="h-3.5 w-3.5" /> Save Study
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate("/notes", { state: { fromStudyTools: true, verse: activeVerse } })} className="gap-1.5">
                <StickyNote className="h-3.5 w-3.5" /> Add to Notes
              </Button>
              <Button variant="outline" size="sm" onClick={() => triggerStudy(activeVerse)} className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </Button>
            </>
          )}
          <Button
            size="sm"
            onClick={handleBuildMessage}
            className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5"
          >
            <MessageSquare className="h-3.5 w-3.5" /> Build Message From This
          </Button>
        </div>
      </div>

      {/* ═══ SCRIPTURE DISPLAY ═══ */}
      <div className="bg-card/60 rounded-2xl border border-border/40 p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="h-4 w-4 text-accent" />
          <span className="font-display font-bold text-lg text-accent">{displayReference}</span>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/50 bg-muted/30 px-2 py-0.5 rounded-full font-medium ml-2">{translation}</span>
        </div>
        {isShowingDefault && (
          <p className="text-foreground/85 leading-[2] text-base font-serif italic">
            "{displayText}"
          </p>
        )}
        {isShowingAIResults && resultTitle && (
          <p className="text-foreground/70 text-sm">{resultTitle}</p>
        )}
      </div>

      {/* ═══ INITIAL LOADING ═══ */}
      {isStudying && !hasResults && (
        <div className="space-y-6 py-8 animate-fade-in">
          <div className="flex flex-col items-center gap-4 py-10">
            <div className="relative">
              <Loader2 className="h-10 w-10 text-accent animate-spin" />
              <div className="absolute inset-0 h-10 w-10 rounded-full border-2 border-accent/20 animate-pulse" />
            </div>
            <p className="text-sm text-accent font-semibold tracking-wide">Analyzing passage…</p>
            <p className="text-xs text-muted-foreground">Running multi-engine study pipeline…</p>
          </div>
        </div>
      )}

      {/* ═══ TABS ═══ */}
      {showTabs && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-muted/50 h-12 w-full justify-start gap-1 overflow-x-auto">
            <TabsTrigger value="commentary" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <BookOpen className="h-4 w-4" /> Commentary <TabStatusDot status={tabStatusFor("commentary")} />
            </TabsTrigger>
            <TabsTrigger value="greek" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Languages className="h-4 w-4" /> Greek / Hebrew <TabStatusDot status={tabStatusFor("greek_hebrew")} />
            </TabsTrigger>
            <TabsTrigger value="crossref" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Link2 className="h-4 w-4" /> Cross References <TabStatusDot status={tabStatusFor("cross_references")} />
            </TabsTrigger>
            <TabsTrigger value="doctrine" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Cross className="h-4 w-4" /> Doctrinal Assistant <TabStatusDot status={tabStatusFor("doctrinal")} />
            </TabsTrigger>
            <TabsTrigger value="topical" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
              <Map className="h-4 w-4" /> Topical Chains <TabStatusDot status={tabStatusFor("topical_chains")} />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="commentary" className="mt-6">
            {renderTabContent("commentary",
              <StaticCommentaryTab data={DEFAULT_DATA.commentary} />,
              (data) => <AICommentaryTab data={data} />
            )}
          </TabsContent>

          <TabsContent value="greek" className="mt-6">
            {renderTabContent("greek_hebrew",
              <StaticGreekHebrewTab data={DEFAULT_DATA.wordStudies} selectedWord={selectedWord} onSelectWord={handleWordSelect} />,
              (data) => <AIGreekHebrewTab data={data} />
            )}
          </TabsContent>

          <TabsContent value="crossref" className="mt-6">
            {renderTabContent("cross_references",
              <StaticCrossReferencesTab data={DEFAULT_DATA.crossRefGroups} />,
              (data) => <AICrossReferencesTab data={data} />
            )}
          </TabsContent>

          <TabsContent value="doctrine" className="mt-6">
            {renderTabContent("doctrinal",
              <StaticDoctrinalTab data={DEFAULT_DATA.doctrinalSections} />,
              (data) => <AIDoctrinalTab data={data} />
            )}
          </TabsContent>

          <TabsContent value="topical" className="mt-6">
            {renderTabContent("topical_chains",
              <StaticTopicalChainsTab data={DEFAULT_DATA.topicalChains} />,
              (data) => <AITopicalChainsTab data={data} />
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* ═══ ERROR: no results after study ═══ */}
      {!hasResults && !isStudying && !isShowingDefault && activeVerse && (
        <div className="text-center py-12 space-y-4 bg-card rounded-2xl border border-border/50 p-8">
          <BookOpen className="h-10 w-10 text-muted-foreground/30 mx-auto" />
          <p className="text-sm text-muted-foreground">Unable to generate study for this verse.</p>
          <Button variant="outline" size="sm" onClick={() => triggerStudy(activeVerse)} className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* ═══ BOTTOM ACTIONS ═══ */}
      {(hasResults || isShowingDefault) && !isStudying && (
        <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/study-engine")} className="gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" /> Continue in Study Engine
            </Button>
            {hasResults && (
              <Button variant="outline" size="sm" onClick={() => { setActiveVerse(""); setVerseInput(""); clearResults(); setSelectedWord(null); }} className="gap-1.5">
                <Search className="h-3.5 w-3.5" /> Study Another Passage
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
