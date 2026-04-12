import { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, ArrowDown, Sparkles, MessageSquare, Link2, Languages, Eye, Layers, Target, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FEATURED_STUDY, FEATURED_STUDY_PASSAGE } from "@/data/featuredStudy";

/* ─── Collapsible Section ─── */
function Section({ title, icon, defaultOpen = false, children }: { title: string; icon?: React.ReactNode; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card className="border-border/40 bg-card overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-5 hover:bg-muted/20 transition-colors">
        <div className="flex items-center gap-2.5">
          {icon}
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>
      {open && <CardContent className="px-5 pb-5 pt-0">{children}</CardContent>}
    </Card>
  );
}

/* ─── Word Chip ─── */
function WordChip({ word }: { word: typeof FEATURED_STUDY.wordStudies[0] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border/40 rounded-xl overflow-hidden bg-card">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors">
        <div className="flex items-center gap-2">
          <Badge className="bg-accent/10 text-accent border-accent/20 text-[10px] hover:bg-accent/10">{word.word}</Badge>
          <span className="text-xs text-muted-foreground/60 italic">{word.greek}</span>
        </div>
        {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-2.5 border-t border-border/30 pt-3">
          <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Meaning</span><p className="text-sm text-foreground/85 leading-relaxed mt-0.5">{word.meaning}</p></div>
          <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Implication</span><p className="text-sm text-foreground/85 leading-relaxed mt-0.5">{word.implication}</p></div>
          <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Role in the Progression</span><p className="text-sm text-foreground/85 leading-relaxed mt-0.5">{word.contribution}</p></div>
        </div>
      )}
    </div>
  );
}

/* ─── Chain Item ─── */
function ChainItem({ item, index, isLast }: { item: typeof FEATURED_STUDY.chainStudy[0]; index: number; isLast: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      {!isLast && <div className="absolute left-5 top-12 bottom-0 w-px bg-accent/20" />}
      <div className="flex gap-3">
        <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 z-10 text-sm font-semibold text-accent">{index + 1}</div>
        <div className="flex-1">
          <button onClick={() => setOpen(!open)} className="w-full text-left flex items-center justify-between py-2 hover:opacity-80 transition-opacity">
            <span className="text-sm font-semibold text-foreground">{item.quality}</span>
            {open ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
          </button>
          <p className="text-xs text-muted-foreground leading-relaxed mb-2">{item.definition}</p>
          {open && (
            <div className="space-y-2 pb-4 animate-in fade-in duration-200">
              <div className="bg-muted/30 rounded-xl p-3">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Builds On</span>
                <p className="text-sm text-foreground/80 leading-relaxed mt-0.5">{item.buildsOn}</p>
              </div>
              <div className="bg-destructive/5 rounded-xl p-3">
                <span className="text-[10px] uppercase tracking-wider text-destructive/60 font-medium">If Missing</span>
                <p className="text-sm text-foreground/80 leading-relaxed mt-0.5">{item.ifMissing}</p>
              </div>
              <div className="bg-accent/5 rounded-xl p-3">
                <span className="text-[10px] uppercase tracking-wider text-accent/60 font-medium">Produces</span>
                <p className="text-sm text-foreground/80 leading-relaxed mt-0.5">{item.produces}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN FEATURED STUDY VIEW
   ═══════════════════════════════════════════ */

interface FeaturedStudyViewProps {
  onBuildMessage?: () => void;
}

export default function FeaturedStudyView({ onBuildMessage }: FeaturedStudyViewProps) {
  const [deeperOpen, setDeeperOpen] = useState(false);
  const s = FEATURED_STUDY;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="mb-2">
        <Badge className="bg-accent/10 text-accent border-accent/20 text-[10px] mb-3 hover:bg-accent/10">Featured Study</Badge>
        <h2 className="font-['Playfair_Display'] text-xl sm:text-2xl font-bold text-foreground leading-snug">{s.title}</h2>
        <p className="text-sm text-muted-foreground mt-1.5">{s.subtitle}</p>
      </div>

      {/* Passage Text */}
      <Section title="Passage — 2 Peter 1:1–10 (KJV)" icon={<BookOpen className="h-4 w-4 text-accent" />} defaultOpen>
        <p className="text-sm text-foreground/80 leading-[1.85] whitespace-pre-line italic">{FEATURED_STUDY_PASSAGE}</p>
        <Separator className="my-4 bg-border/30" />
        <div>
          <span className="text-[10px] uppercase tracking-wider text-accent/70 font-semibold">Big Picture</span>
          <p className="text-sm text-foreground/85 leading-relaxed mt-1">{s.bigPicture}</p>
        </div>
      </Section>

      {/* NEW: Faith as Knowledge of God */}
      <Card className="border-accent/20 bg-card overflow-hidden ring-1 ring-accent/10">
        <div className="p-5 bg-accent/5 border-b border-accent/10">
          <div className="flex items-center gap-2.5">
            <Eye className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-semibold text-foreground">{s.faithAsKnowledge.title}</h3>
          </div>
          <p className="text-sm text-muted-foreground mt-1.5">{s.faithAsKnowledge.summary}</p>
        </div>
        <CardContent className="p-5 space-y-4">
          {s.faithAsKnowledge.anchors.map((a, i) => (
            <div key={i} className="border-l-2 border-accent/30 pl-4 space-y-1">
              <Badge variant="outline" className="text-[10px] text-accent border-accent/20">{a.verse}</Badge>
              <p className="text-sm text-foreground/80 italic leading-relaxed">{a.text}</p>
              <p className="text-sm text-foreground/85 leading-relaxed">{a.insight}</p>
            </div>
          ))}
          <div className="bg-accent/5 rounded-xl p-4 border border-accent/10 mt-2">
            <p className="text-sm text-foreground/85 leading-relaxed">{s.faithAsKnowledge.conclusion}</p>
          </div>
        </CardContent>
      </Card>

      {/* NEW: Knowledge Distinction */}
      <Section title={s.knowledgeDistinction.title} icon={<Languages className="h-4 w-4 text-accent" />} defaultOpen>
        <p className="text-xs text-muted-foreground mb-4">{s.knowledgeDistinction.subtitle}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {s.knowledgeDistinction.terms.map((t, i) => (
            <div key={i} className={`rounded-xl p-4 border ${t.role === 'revelation' ? 'bg-accent/5 border-accent/15' : 'bg-muted/30 border-border/30'}`}>
              <span className="text-xs italic text-muted-foreground">{t.greek}</span>
              <h4 className="text-sm font-semibold text-foreground mt-1">{t.label}</h4>
              <Badge variant="outline" className="text-[9px] mt-1 text-muted-foreground border-border/30">{t.verses}</Badge>
              <p className="text-sm text-foreground/80 leading-relaxed mt-2">{t.meaning}</p>
            </div>
          ))}
        </div>
        <div className="bg-accent/5 rounded-xl p-4 border border-accent/10 mt-4">
          <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">The Connection</span>
          <p className="text-sm text-foreground/85 leading-relaxed mt-1">{s.knowledgeDistinction.connection}</p>
        </div>
      </Section>

      {/* Key Themes */}
      <Section title="Key Themes" icon={<Sparkles className="h-4 w-4 text-accent" />} defaultOpen>
        <div className="space-y-3">
          {s.keyThemes.map((t, i) => (
            <div key={i} className="bg-muted/30 rounded-xl p-3.5">
              <span className="text-xs font-semibold text-foreground">{t.theme}</span>
              <p className="text-sm text-foreground/75 leading-relaxed mt-0.5">{t.detail}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* NEW: Theological Through-line */}
      <Section title={s.theologicalThroughLine.title} icon={<Layers className="h-4 w-4 text-accent" />}>
        <p className="text-xs text-muted-foreground mb-4">{s.theologicalThroughLine.subtitle}</p>
        <div className="space-y-3">
          {s.theologicalThroughLine.steps.map((step, i) => (
            <div key={i} className="flex gap-3">
              <div className="h-7 w-7 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 text-xs font-semibold text-accent">{i + 1}</div>
              <div>
                <span className="text-sm font-semibold text-foreground">{step.label}</span>
                <p className="text-sm text-foreground/75 leading-relaxed mt-0.5">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* NEW: Core Goal */}
      <Card className="border-accent/20 bg-card overflow-hidden ring-1 ring-accent/10">
        <div className="p-5 bg-accent/5 border-b border-accent/10">
          <div className="flex items-center gap-2.5">
            <Target className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-semibold text-foreground">{s.coreGoal.title}</h3>
          </div>
        </div>
        <CardContent className="p-5">
          <p className="text-sm text-foreground/85 leading-[1.85]">{s.coreGoal.content}</p>
        </CardContent>
      </Card>

      {/* NEW: Corruption vs Formation */}
      <Section title={s.corruptionVsFormation.title} icon={<ShieldAlert className="h-4 w-4 text-accent" />}>
        <p className="text-xs text-muted-foreground mb-4">{s.corruptionVsFormation.subtitle}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl p-4 border border-destructive/20 bg-destructive/5">
            <span className="text-xs font-semibold text-destructive">{s.corruptionVsFormation.corruption.label}</span>
            <p className="text-sm text-foreground/80 leading-relaxed mt-1.5">{s.corruptionVsFormation.corruption.text}</p>
          </div>
          <div className="rounded-xl p-4 border border-accent/20 bg-accent/5">
            <span className="text-xs font-semibold text-accent">{s.corruptionVsFormation.formation.label}</span>
            <p className="text-sm text-foreground/80 leading-relaxed mt-1.5">{s.corruptionVsFormation.formation.text}</p>
          </div>
        </div>
        <div className="bg-muted/30 rounded-xl p-4 mt-3">
          <p className="text-sm text-foreground/85 leading-relaxed">{s.corruptionVsFormation.summary}</p>
        </div>
      </Section>

      {/* Word Studies */}
      <Section title="Word Study Highlights" icon={<Languages className="h-4 w-4 text-accent" />}>
        <div className="space-y-2">
          {s.wordStudies.map((w, i) => <WordChip key={i} word={w} />)}
        </div>
      </Section>

      {/* Passage Flow */}
      <Section title="Passage Flow" icon={<ArrowDown className="h-4 w-4 text-accent" />}>
        <div className="space-y-4">
          {s.passageFlow.map((p, i) => (
            <div key={i} className="border-l-2 border-accent/30 pl-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] text-accent border-accent/20">{p.reference}</Badge>
                <span className="text-xs font-semibold text-foreground">{p.title}</span>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed">{p.explanation}</p>
              <p className="text-xs text-muted-foreground"><strong>Reveals:</strong> {p.reveals}</p>
              <p className="text-xs text-muted-foreground"><strong>Why it matters:</strong> {p.matters}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Chain Study — Centerpiece */}
      <Card className="border-accent/20 bg-card overflow-hidden ring-1 ring-accent/10">
        <div className="p-5 bg-accent/5 border-b border-accent/10">
          <div className="flex items-center gap-2.5">
            <Link2 className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-semibold text-foreground">The Growth Chain</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Faith → Virtue → Knowledge → Temperance → Patience → Godliness → Brotherly Kindness → Charity</p>
        </div>
        <CardContent className="p-5 space-y-1">
          {s.chainStudy.map((item, i) => (
            <ChainItem key={i} item={item} index={i} isLast={i === s.chainStudy.length - 1} />
          ))}
          <Separator className="my-4 bg-border/30" />
          <div className="bg-muted/30 rounded-xl p-4 border border-border/30">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-semibold">Architecture, Not a List</span>
            <p className="text-sm text-foreground/85 leading-relaxed mt-1">{s.chainSummary}</p>
          </div>
          <div className="bg-accent/5 rounded-xl p-4 border border-accent/10 mt-3">
            <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">Why the Order Matters</span>
            <p className="text-sm text-foreground/85 leading-relaxed mt-1">{s.orderMatters}</p>
          </div>
        </CardContent>
      </Card>

      {/* NEW: Ending Insight (vv. 8–10) */}
      <Card className="border-border/40 bg-card overflow-hidden">
        <div className="p-5 border-b border-border/30">
          <h3 className="text-sm font-semibold text-foreground">{s.endingInsight.title}</h3>
        </div>
        <CardContent className="p-5 space-y-4">
          <div className="bg-accent/5 rounded-xl p-4 border border-accent/10">
            <span className="text-xs font-semibold text-accent">{s.endingInsight.fruitfulness.label}</span>
            <p className="text-sm text-foreground/80 leading-relaxed mt-1.5">{s.endingInsight.fruitfulness.text}</p>
          </div>
          <div className="bg-destructive/5 rounded-xl p-4 border border-destructive/20">
            <span className="text-xs font-semibold text-destructive">{s.endingInsight.blindness.label}</span>
            <p className="text-sm text-foreground/80 leading-relaxed mt-1.5">{s.endingInsight.blindness.text}</p>
          </div>
          <div className="bg-muted/30 rounded-xl p-4 border border-border/30">
            <span className="text-xs font-semibold text-foreground">{s.endingInsight.neverFall.label}</span>
            <p className="text-sm text-foreground/80 leading-relaxed mt-1.5">{s.endingInsight.neverFall.text}</p>
          </div>
        </CardContent>
      </Card>

      {/* Theological Insight */}
      <Section title="Theological Insight">
        <div className="space-y-3">
          {Object.entries(s.theologicalInsight).map(([key, val]) => (
            <div key={key} className="bg-muted/30 rounded-xl p-3.5">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">{key}</span>
              <p className="text-sm text-foreground/85 leading-relaxed mt-0.5">{val}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Practical Application */}
      <Section title="Practical Application">
        <div className="space-y-2">
          {s.practicalApplication.map((q, i) => (
            <p key={i} className="text-sm text-foreground/80 leading-relaxed flex gap-2">
              <span className="text-accent shrink-0">•</span> {q}
            </p>
          ))}
        </div>
      </Section>

      {/* Preaching Insight */}
      <Section title="Preaching Insight" icon={<MessageSquare className="h-4 w-4 text-accent" />}>
        <div className="space-y-3">
          {s.preachingInsights.map((p, i) => (
            <div key={i} className="border-l-2 border-accent/30 pl-4">
              <span className="text-xs font-semibold text-foreground">{p.theme}</span>
              <p className="text-sm text-muted-foreground mt-0.5">{p.angle}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Take Me Deeper */}
      {!deeperOpen && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            onClick={() => setDeeperOpen(true)}
            className="rounded-xl gap-2 border-accent/30 text-accent hover:bg-accent/5 hover:text-accent"
          >
            <ArrowDown className="h-4 w-4" /> Take Me Deeper
          </Button>
        </div>
      )}

      {deeperOpen && (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Section title="Cross References" icon={<Link2 className="h-4 w-4 text-accent" />} defaultOpen>
            <div className="space-y-2">
              {s.crossReferences.map((cr, i) => (
                <p key={i} className="text-sm text-foreground/80 leading-relaxed">
                  <strong className="text-foreground">{cr.reference}</strong> — {cr.connection}
                </p>
              ))}
            </div>
          </Section>

          <Section title="Doctrinal Connections" defaultOpen>
            <div className="space-y-2">
              {s.doctrinalConnections.map((d, i) => (
                <p key={i} className="text-sm text-foreground/80 leading-relaxed flex gap-2">
                  <span className="text-accent shrink-0">•</span> {d}
                </p>
              ))}
            </div>
          </Section>
        </div>
      )}

      {/* Build Message CTA */}
      {onBuildMessage && (
        <div className="flex justify-center pt-4 pb-2">
          <Button onClick={onBuildMessage} className="rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground gap-2 px-6 py-5 text-sm font-semibold">
            <MessageSquare className="h-4 w-4" /> Build Message From This
          </Button>
        </div>
      )}
    </div>
  );
}
