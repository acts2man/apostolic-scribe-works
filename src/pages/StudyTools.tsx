import { useState } from "react";
import {
  BookMarked, Languages, Link2, Map, Cross, Eye, BookOpen, FileText,
  Lightbulb, Heart, AlertTriangle, ChevronDown, ChevronUp, Save,
  StickyNote, MessageSquare, ArrowRight, Target, CheckCircle, XCircle,
  Scale, Mic, Search, ChevronRight, Sparkles, Crown,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { studyToolsVerses, availableTranslations, type WordStudyEntry, type CrossRefGroup, type TopicalChain } from "@/data/studyToolsData";

const sectionIcons: Record<string, any> = {
  Eye, BookOpen, FileText, Lightbulb, Heart, AlertTriangle,
  Target, CheckCircle, XCircle, Scale, Mic,
};

export default function StudyTools() {
  const navigate = useNavigate();
  const [verseInput, setVerseInput] = useState("John 3:5");
  const [activeVerse, setActiveVerse] = useState("John 3:5");
  const [translation, setTranslation] = useState("KJV");
  const [activeTab, setActiveTab] = useState("commentary");
  const [expandedWords, setExpandedWords] = useState<Record<number, boolean>>({});
  const [expandedRefs, setExpandedRefs] = useState<Record<string, boolean>>({});
  const [expandedChains, setExpandedChains] = useState<Record<number, boolean>>({ 0: true });

  const verseData = studyToolsVerses[activeVerse];

  const handleVerseSearch = () => {
    const trimmed = verseInput.trim();
    if (studyToolsVerses[trimmed]) {
      setActiveVerse(trimmed);
      toast.success(`Loaded study for ${trimmed}`);
    } else {
      toast.info("Study data for this verse is being prepared. Try John 3:5 for now.");
    }
  };

  const toggleWord = (i: number) => setExpandedWords(p => ({ ...p, [i]: !p[i] }));
  const toggleRef = (key: string) => setExpandedRefs(p => ({ ...p, [key]: !p[key] }));
  const toggleChain = (i: number) => setExpandedChains(p => ({ ...p, [i]: !p[i] }));

  const categoryColors: Record<string, string> = {
    doctrinal: "bg-accent/15 text-accent",
    thematic: "bg-blue-100 text-blue-700",
    fulfillment: "bg-emerald-100 text-emerald-700",
    manifestation: "bg-purple-100 text-purple-700",
    prophecy: "bg-amber-100 text-amber-700",
    parallel: "bg-rose-100 text-rose-700",
  };

  const handleSave = () => toast.success("Study saved to your library");
  const handleAddToNotes = () => {
    navigate("/app/notes", { state: { fromStudyTools: true, verse: activeVerse, content: verseData?.text } });
    toast.success("Added to notes");
  };
  const handleBuildMessage = () => {
    if (!verseData) return;
    const context = verseData.commentary.map(s => `## ${s.title}\n${s.content}`).join("\n\n");
    navigate("/app/sermon-builder", {
      state: {
        fromStudy: true,
        studyContext: {
          scripture: activeVerse,
          title: `Message from ${activeVerse}`,
          bigPicture: verseData.commentary[0]?.content || "",
          governingTruth: verseData.doctrinalSections[1]?.content || "",
          deepestTension: verseData.doctrinalSections[2]?.content || "",
          revelationInsights: verseData.commentary[3]?.content || "",
          formationGoals: verseData.commentary[4]?.content || "",
          suggestedDirections: [`Preach from ${activeVerse} connecting to Acts 2:38`],
          fullContext: context,
        },
      },
    });
  };

  if (!verseData) {
    return (
      <div className="max-w-[1100px] mx-auto py-12 text-center space-y-4">
        <BookMarked className="h-12 w-12 text-accent mx-auto" />
        <h1 className="font-display text-2xl font-bold text-foreground">Study Tools</h1>
        <p className="text-muted-foreground">Enter a verse to begin studying.</p>
        <div className="flex gap-2 max-w-md mx-auto">
          <Input value={verseInput} onChange={e => setVerseInput(e.target.value)} placeholder="e.g. John 3:5" onKeyDown={e => e.key === "Enter" && handleVerseSearch()} />
          <Button onClick={handleVerseSearch} className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Search className="h-4 w-4 mr-1.5" /> Study
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground flex items-center gap-3">
          <BookMarked className="h-7 w-7 text-accent" /> Study Tools
        </h1>
        <p className="text-muted-foreground mt-1 text-sm max-w-2xl">
          A premium scripture research environment for commentary, original language, cross-references, doctrinal insight, and topical study.
        </p>
      </div>

      {/* Verse Selector + Translation + Actions */}
      <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex gap-2">
            <Input
              value={verseInput}
              onChange={e => setVerseInput(e.target.value)}
              placeholder="Enter verse or passage..."
              onKeyDown={e => e.key === "Enter" && handleVerseSearch()}
              className="flex-1"
            />
            <Button onClick={handleVerseSearch} size="sm" className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0">
              <Search className="h-4 w-4 mr-1.5" /> Study
            </Button>
          </div>
          <Select value={translation} onValueChange={setTranslation}>
            <SelectTrigger className="w-[120px] shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableTranslations.map(t => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Current verse display */}
        <div className="bg-accent/5 border border-accent/15 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-2">{activeVerse} · {translation}</p>
          <p className="text-foreground leading-relaxed font-medium italic">"{verseData.text}"</p>
        </div>

        {/* Primary Actions */}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
            <Save className="h-3.5 w-3.5" /> Save Study
          </Button>
          <Button variant="outline" size="sm" onClick={handleAddToNotes} className="gap-1.5">
            <StickyNote className="h-3.5 w-3.5" /> Add to Notes
          </Button>
          <Button size="sm" onClick={handleBuildMessage} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> Build Message From This
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-muted/50 h-12 w-full justify-start gap-1 overflow-x-auto">
          <TabsTrigger value="commentary" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
            <BookOpen className="h-4 w-4" /> Commentary
          </TabsTrigger>
          <TabsTrigger value="greek" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
            <Languages className="h-4 w-4" /> Greek / Hebrew
          </TabsTrigger>
          <TabsTrigger value="crossref" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
            <Link2 className="h-4 w-4" /> Cross References
          </TabsTrigger>
          <TabsTrigger value="doctrine" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
            <Cross className="h-4 w-4" /> Doctrinal Assistant
          </TabsTrigger>
          <TabsTrigger value="topical" className="data-[state=active]:bg-card data-[state=active]:shadow-sm gap-1.5 text-sm font-medium">
            <Map className="h-4 w-4" /> Topical Chains
          </TabsTrigger>
        </TabsList>

        {/* TAB 1 — COMMENTARY */}
        <TabsContent value="commentary" className="mt-6 space-y-4">
          {verseData.commentary.map((section, i) => {
            const Icon = sectionIcons[section.icon] || BookOpen;
            return (
              <div key={i} className="bg-card rounded-2xl border border-border/50 p-6 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-accent" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground">{section.title}</h3>
                </div>
                {section.content.split("\n\n").map((para, j) => (
                  <p key={j} className="text-foreground/80 leading-relaxed text-[15px] mb-3 last:mb-0">{para}</p>
                ))}
              </div>
            );
          })}
        </TabsContent>

        {/* TAB 2 — GREEK / HEBREW */}
        <TabsContent value="greek" className="mt-6 space-y-3">
          <div className="bg-card rounded-2xl border border-border/50 p-6 shadow-sm mb-4">
            <div className="flex items-center gap-2.5 mb-2">
              <Languages className="h-5 w-5 text-accent" />
              <h3 className="font-display text-lg font-semibold text-foreground">Original Language Word Studies</h3>
            </div>
            <p className="text-muted-foreground text-sm">Click any word below to expand its full study. Each entry moves from lexical definition to contextual meaning to deeper spiritual insight.</p>
          </div>

          {verseData.wordStudies.map((word, i) => (
            <div key={i} className="bg-card rounded-2xl border border-border/50 shadow-sm transition-shadow hover:shadow-md overflow-hidden">
              <button
                onClick={() => toggleWord(i)}
                className="w-full flex items-center justify-between p-5 text-left hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-display text-foreground leading-none">{word.original}</p>
                    <p className="text-[11px] text-muted-foreground italic mt-1">{word.transliteration}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">"{word.english}"</p>
                    <p className="text-xs text-muted-foreground">{word.pronunciation} · {word.language}</p>
                  </div>
                </div>
                {expandedWords[i] ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
              </button>

              {expandedWords[i] && (
                <div className="px-5 pb-5 space-y-4 border-t border-border/50 pt-4 animate-fade-in">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-1.5">Lexical Meaning</p>
                    <p className="text-foreground/80 text-sm leading-relaxed">{word.lexicalMeaning}</p>
                  </div>
                  <Separator />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-1.5">Contextual Meaning in This Verse</p>
                    <p className="text-foreground/80 text-sm leading-relaxed">{word.contextualMeaning}</p>
                  </div>
                  <Separator />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-1.5">Why This Wording Matters</p>
                    <p className="text-foreground/80 text-sm leading-relaxed">{word.whyItMatters}</p>
                  </div>
                  <Separator />
                  <div className="bg-accent/5 border border-accent/15 rounded-xl p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="h-3 w-3" /> Deeper Insight
                    </p>
                    <p className="text-foreground/80 text-sm leading-relaxed">{word.deeperInsight}</p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </TabsContent>

        {/* TAB 3 — CROSS REFERENCES */}
        <TabsContent value="crossref" className="mt-6 space-y-6">
          {verseData.crossRefGroups.map((group, gi) => (
            <div key={gi} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                  <Link2 className="h-3.5 w-3.5 text-accent" />
                </div>
                <h3 className="font-display text-base font-semibold text-foreground">{group.title}</h3>
                <Badge variant="secondary" className="text-[10px] font-medium">{group.refs.length} refs</Badge>
              </div>

              {group.refs.map((cr, ri) => {
                const refKey = `${gi}-${ri}`;
                const isOpen = expandedRefs[refKey];
                return (
                  <div key={ri} className="bg-card rounded-xl border border-border/50 shadow-sm overflow-hidden transition-shadow hover:shadow-md">
                    <button
                      onClick={() => toggleRef(refKey)}
                      className="w-full flex items-start justify-between p-4 text-left hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-accent text-sm">{cr.ref}</span>
                          <Badge className={cn("text-[10px] capitalize", categoryColors[cr.category] || "bg-muted text-muted-foreground")}>
                            {cr.category}
                          </Badge>
                        </div>
                        <p className="text-foreground/70 text-sm leading-relaxed">{cr.relevance}</p>
                      </div>
                      {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground mt-1 shrink-0 ml-3" /> : <ChevronDown className="h-4 w-4 text-muted-foreground mt-1 shrink-0 ml-3" />}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 border-t border-border/50 pt-3 animate-fade-in">
                        <div className="bg-accent/5 border border-accent/15 rounded-lg p-3">
                          <p className="text-foreground italic text-sm leading-relaxed">"{cr.text}"</p>
                          <p className="text-[11px] text-accent font-semibold mt-2">— {cr.ref}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </TabsContent>

        {/* TAB 4 — DOCTRINAL ASSISTANT */}
        <TabsContent value="doctrine" className="mt-6 space-y-4">
          <div className="bg-accent/5 border border-accent/15 rounded-2xl p-5 mb-2">
            <div className="flex items-center gap-2.5 mb-2">
              <Crown className="h-5 w-5 text-accent" />
              <h3 className="font-display text-lg font-semibold text-foreground">Doctrinal Study — {activeVerse}</h3>
            </div>
            <p className="text-muted-foreground text-sm">What this verse establishes, what it does not mean, and how it connects to the broader witness of Scripture.</p>
          </div>

          {verseData.doctrinalSections.map((section, i) => {
            const Icon = sectionIcons[section.icon] || BookOpen;
            return (
              <div key={i} className="bg-card rounded-2xl border border-border/50 p-6 shadow-sm transition-shadow hover:shadow-md">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-accent" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground">{section.title}</h3>
                </div>
                {section.content.split("\n\n").map((para, j) => (
                  <p key={j} className="text-foreground/80 leading-relaxed text-[15px] mb-3 last:mb-0">{para}</p>
                ))}
              </div>
            );
          })}
        </TabsContent>

        {/* TAB 5 — TOPICAL CHAINS */}
        <TabsContent value="topical" className="mt-6 space-y-4">
          <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm mb-2">
            <div className="flex items-center gap-2.5 mb-2">
              <Map className="h-5 w-5 text-accent" />
              <h3 className="font-display text-lg font-semibold text-foreground">Topical Chains from {activeVerse}</h3>
            </div>
            <p className="text-muted-foreground text-sm">See how this verse connects into larger biblical themes. Each chain traces a theological thread through Scripture.</p>
          </div>

          {verseData.topicalChains.map((chain, ci) => {
            const isOpen = expandedChains[ci];
            return (
              <div key={ci} className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden transition-shadow hover:shadow-md">
                <button
                  onClick={() => toggleChain(ci)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                      <Map className="h-4.5 w-4.5 text-accent" />
                    </div>
                    <div>
                      <h4 className="font-display text-base font-semibold text-foreground">{chain.title}</h4>
                      <p className="text-xs text-muted-foreground">{chain.verses.length} linked verses</p>
                    </div>
                  </div>
                  {isOpen ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 border-t border-border/50 pt-4 space-y-5 animate-fade-in">
                    {/* Verse chain — vertical flow */}
                    <div className="space-y-0">
                      {chain.verses.map((v, vi) => (
                        <div key={vi} className="flex gap-3">
                          <div className="flex flex-col items-center">
                            <div className="h-7 w-7 rounded-full bg-accent/15 flex items-center justify-center shrink-0 text-[11px] font-bold text-accent">
                              {vi + 1}
                            </div>
                            {vi < chain.verses.length - 1 && (
                              <div className="w-px flex-1 bg-accent/20 my-1" />
                            )}
                          </div>
                          <div className="pb-4">
                            <p className="font-semibold text-accent text-sm">{v.ref}</p>
                            <p className="text-foreground/70 text-sm leading-relaxed italic">"{v.text}"</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Separator />

                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-1.5">Progression</p>
                      <p className="text-foreground/80 text-sm leading-relaxed">{chain.progression}</p>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-1.5">Why This Connection Matters</p>
                      <p className="text-foreground/80 text-sm leading-relaxed">{chain.whyItMatters}</p>
                    </div>

                    <div className="bg-accent/5 border border-accent/15 rounded-xl p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-1.5 flex items-center gap-1.5">
                        <Sparkles className="h-3 w-3" /> Takeaway
                      </p>
                      <p className="text-foreground/80 text-sm leading-relaxed font-medium">{chain.takeaway}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </TabsContent>
      </Tabs>

      {/* Bottom Action Area */}
      <div className="bg-card rounded-2xl border border-border/50 p-5 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
            <Save className="h-3.5 w-3.5" /> Save Study
          </Button>
          <Button variant="outline" size="sm" onClick={handleAddToNotes} className="gap-1.5">
            <StickyNote className="h-3.5 w-3.5" /> Add to Notes
          </Button>
          <Button size="sm" onClick={handleBuildMessage} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> Build Message From This
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/app/study-engine")} className="gap-1.5">
            <ArrowRight className="h-3.5 w-3.5" /> Continue in Study Engine
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setVerseInput(""); setActiveVerse(""); }} className="gap-1.5">
            <Search className="h-3.5 w-3.5" /> Compare Another Passage
          </Button>
        </div>
      </div>
    </div>
  );
}
