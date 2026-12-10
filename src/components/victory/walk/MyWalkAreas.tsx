import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Loader2, Flame, ArrowUpRight, BookOpen, HandHeart, Footprints,
  ShieldCheck, Sparkles, ChevronRight, Star, CheckCircle2,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import AuthoredHtml from "@/components/victory/AuthoredHtml";
import { useVictoryWalk, type WalkArea } from "@/hooks/useVictoryWalk";
import LoadFailed from "@/components/LoadFailed";
import { weeksSinceReflection, type ReflectionProgress } from "@/lib/victoryWalkEngine";
import { RulingReflectionPanel, ReflectionJournal } from "@/components/victory/walk/RulingReflection";
import { WordStudyPanel, WordStudyJournal } from "@/components/victory/walk/WordStudy";

type Walk = ReturnType<typeof useVictoryWalk>;

export default function MyWalkAreas() {
  const walk = useVictoryWalk();
  // Home deep-links into a specific area via /victory/walk?area=<slug>.
  const [searchParams] = useSearchParams();
  const [openSlug, setOpenSlug] = useState<string | null>(searchParams.get("area"));

  if (walk.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
      </div>
    );
  }

  if (walk.error) {
    return <LoadFailed what="your walk" error={walk.error} onRetry={() => walk.refetch()} />;
  }

  const open = openSlug ? walk.areas.find((a) => a.teaching.slug === openSlug) : null;
  if (open) return <AreaDetail area={open} walk={walk} onBack={() => setOpenSlug(null)} />;

  const keystone = walk.areas.find((a) => a.teaching.is_keystone);
  const rest = walk.areas.filter((a) => !a.teaching.is_keystone);

  return (
    <div className="space-y-6">
      {keystone && <KeystoneCard area={keystone} walk={walk} onOpen={() => setOpenSlug(keystone.teaching.slug)} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {rest.map((a) => (
          <AreaCard key={a.teaching.slug} area={a} walk={walk} onOpen={() => setOpenSlug(a.teaching.slug)} />
        ))}
      </div>
    </div>
  );
}

// ── Icons & progress text ────────────────────────────────────────────────────
function areaIcon(slug: string, className = "h-5 w-5") {
  switch (slug) {
    case "ruling-your-spirit": return <ShieldCheck className={className} />;
    case "prayer": return <HandHeart className={className} />;
    case "the-word": return <BookOpen className={className} />;
    case "ministry": return <Sparkles className={className} />;
    case "submission": return <Footprints className={className} />;
    default: return <Flame className={className} />;
  }
}

function progressSummary(a: WalkArea): string {
  const p: any = a.progress;
  if (a.archetype === "ladder") {
    if (a.escalating) {
      const rung = a.rungs[p.current_level]?.title || `Level ${(p.current_level ?? 0) + 1}`;
      const atTop = (p.current_level ?? 0) >= Math.max(0, a.rungs.length - 1);
      return atTop ? `${rung} · steady at the top rung` : `${rung} · ${Math.min(p.consistency ?? 0, 7)}/7 toward the next step`;
    }
    return `${p.total_practices ?? 0} chapter${(p.total_practices ?? 0) === 1 ? "" : "s"} studied`;
  }
  if (a.archetype === "daily-vigilance") {
    return `${p.current_streak ?? 0}-day watch · longest ${p.longest_streak ?? 0}`;
  }
  if (a.archetype === "commitment") {
    return p.committed ? `Committed · ${(p.milestones?.length ?? 0)} milestone${(p.milestones?.length ?? 0) === 1 ? "" : "s"}` : "Not yet committed";
  }
  if (a.archetype === "reflection") {
    const w = weeksSinceReflection(a.progress as unknown as ReflectionProgress);
    return `${p.cycles_completed ?? 0} cycle${(p.cycles_completed ?? 0) === 1 ? "" : "s"}${w && w > 1 ? ` · ${w}w since last` : ""}`;
  }
  return "";
}

function primaryActionLabel(a: WalkArea): string {
  if (a.teaching.slug === "ruling-your-spirit") {
    return a.practicedThisPeriod ? "View tonight's reflection" : "Evening reflection";
  }
  if (a.teaching.slug === "the-word") {
    return a.practicedThisPeriod ? "View this week's study" : "Log this week's study";
  }
  switch (a.archetype) {
    case "ladder": return a.escalating ? "Log prayer" : "I studied this week's chapter";
    case "daily-vigilance": return "Complete today's watch";
    case "reflection": return "Complete reflection";
    case "commitment": return (a.progress as any).committed ? "Add a milestone" : "Record commitment";
    default: return "Open";
  }
}

// Whether the primary action runs inline on a card, or needs the detail view.
function actionNeedsDetail(a: WalkArea): boolean {
  // Ruling Your Spirit (five gates) and the Word (chapter + method) capture detail
  // in the detail view, so their overview buttons open detail rather than logging
  // an empty entry inline.
  return (
    a.archetype === "commitment" ||
    a.teaching.slug === "ruling-your-spirit" ||
    a.teaching.slug === "the-word"
  );
}

function runPrimary(a: WalkArea, walk: Walk) {
  if (a.archetype === "ladder" || a.archetype === "daily-vigilance" || a.archetype === "reflection") {
    walk.logPractice.mutate({ slug: a.teaching.slug });
  }
}

// ── Cards ────────────────────────────────────────────────────────────────────
function KeystoneCard({ area, walk, onOpen }: { area: WalkArea; walk: Walk; onOpen: () => void }) {
  const busy = walk.logPractice.isPending;
  return (
    <div
      className="relative overflow-hidden rounded-[1.75rem] border border-accent/30 bg-charcoal-black p-6 md:p-7"
      style={{ boxShadow: "0 24px 60px -24px hsl(var(--gold) / 0.28), inset 0 1px 0 hsl(var(--warm-white) / 0.05)" }}
    >
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, hsl(var(--gold) / 0.10) 0%, transparent 60%)" }} />
      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] font-semibold text-accent">
            <Star className="h-3 w-3" /> Keystone
          </span>
          <span className="text-[11px] text-warm-white/40">the walls everything else sits inside</span>
        </div>
        <button onClick={onOpen} className="text-left w-full group">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
              {areaIcon(area.teaching.slug, "h-6 w-6")}
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-2xl text-warm-white leading-tight flex items-center gap-2">
                {area.teaching.title}
                <ChevronRight className="h-4 w-4 text-warm-white/30 group-hover:text-accent transition-colors" />
              </h3>
              {area.teaching.tagline && <p className="text-sm text-warm-white/55 mt-0.5">{area.teaching.tagline}</p>}
            </div>
          </div>
        </button>
        <p className="text-[13px] text-accent/90 mt-4 font-medium">{progressSummary(area)}</p>
        <div className="mt-4">
          <Button
            onClick={() => (actionNeedsDetail(area) ? onOpen() : runPrimary(area, walk))}
            disabled={busy}
            className="bg-accent text-charcoal-black hover:bg-accent/90"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>{primaryActionLabel(area)}</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

function AreaCard({ area, walk, onOpen }: { area: WalkArea; walk: Walk; onOpen: () => void }) {
  const busy = walk.logPractice.isPending;
  return (
    <div className="rounded-2xl border border-accent/15 bg-charcoal-black p-5 flex flex-col">
      <button onClick={onOpen} className="text-left group">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
            {areaIcon(area.teaching.slug)}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-warm-white leading-tight flex items-center gap-1.5">
              {area.teaching.title}
              <ChevronRight className="h-3.5 w-3.5 text-warm-white/25 group-hover:text-accent transition-colors" />
            </h3>
            {area.teaching.tagline && <p className="text-[12px] text-warm-white/45 truncate">{area.teaching.tagline}</p>}
          </div>
        </div>
      </button>
      <p className="text-[12px] text-accent/85 mt-3">{progressSummary(area)}</p>
      <div className="mt-4 flex-1 flex items-end">
        <Button
          size="sm"
          variant="outline"
          onClick={() => (actionNeedsDetail(area) ? onOpen() : runPrimary(area, walk))}
          disabled={busy}
          className="w-full bg-transparent border-accent/30 text-warm-white hover:bg-accent/10 hover:text-warm-white"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : primaryActionLabel(area)}
        </Button>
      </div>
    </div>
  );
}

// ── Detail view ──────────────────────────────────────────────────────────────
function AreaDetail({ area, walk, onBack }: { area: WalkArea; walk: Walk; onBack: () => void }) {
  const t = area.teaching;
  const recent = walk.activity.filter((e) => e.area_slug === t.slug).slice(0, 8);

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-charcoal-black/5 px-3 py-1.5 text-sm font-medium text-charcoal-black hover:bg-accent/10 hover:text-accent hover:border-accent/50 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> All areas
      </button>

      {/* Header */}
      <div className="rounded-2xl border border-accent/20 bg-charcoal-black p-6">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          {t.is_keystone && <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] font-semibold text-accent"><Star className="h-3 w-3" /> Keystone</span>}
          <span className="text-[10px] uppercase tracking-wider text-warm-white/35">{t.archetype}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">{areaIcon(t.slug, "h-6 w-6")}</div>
          <div>
            <h2 className="font-display text-2xl text-warm-white leading-tight">{t.title}</h2>
            {t.tagline && <p className="text-sm text-warm-white/55">{t.tagline}</p>}
          </div>
        </div>
      </div>

      {/* Progress + actions */}
      <ActionPanel area={area} walk={walk} />

      {/* Authored teaching */}
      <Authored title="The Why" html={t.why_html} />
      <Authored title="The Principle" html={t.principle_html} />
      <Progression area={area} />
      <Scriptures area={area} />
      <Authored title="The Accountability" html={t.accountability_html} />

      {/* Recent activity — reflection/study journals for the keystone & the Word, plain log elsewhere */}
      {t.slug === "ruling-your-spirit" ? (
        <ReflectionJournal activity={walk.activity} slug={t.slug} />
      ) : t.slug === "the-word" ? (
        <WordStudyJournal activity={walk.activity} slug={t.slug} />
      ) : recent.length > 0 ? (
        <Block title="Recent">
          <ul className="space-y-2">
            {recent.map((e) => (
              <li key={e.id} className="flex items-center gap-2 text-[13px] text-warm-white/70">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent/70 shrink-0" />
                <span className="capitalize">{e.event_type.replace(/_/g, " ")}</span>
                <span className="text-warm-white/35 ml-auto">{format(new Date(e.created_at), "MMM d")}</span>
              </li>
            ))}
          </ul>
        </Block>
      ) : null}
    </div>
  );
}

function ActionPanel({ area, walk }: { area: WalkArea; walk: Walk }) {
  const p: any = area.progress;
  const busy = walk.logPractice.isPending || walk.confirmStepUp.isPending || walk.recordCommitment.isPending || walk.addMilestone.isPending || walk.saveWordStudyDetail.isPending;
  const [commitText, setCommitText] = useState<string>(p.commitment_text ?? "");
  const [milestone, setMilestone] = useState("");

  return (
    <Block title="Your Walk Here">
      <p className="text-[13px] text-accent/90 font-medium mb-4">{progressSummary(area)}</p>

      {/* Ladder step-up invitation (never automatic) */}
      {area.stepUpAvailable && (
        <div className="mb-4 rounded-xl border border-accent/30 bg-accent/5 p-4">
          <p className="text-sm text-warm-white/85">
            You've been consistent — ready to step up to <span className="text-accent font-semibold">{area.nextRungTitle}</span>?
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" disabled={busy} onClick={() => walk.confirmStepUp.mutate(area.teaching.slug)} className="bg-accent text-charcoal-black hover:bg-accent/90">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ArrowUpRight className="h-4 w-4 mr-1" /> Step up</>}
            </Button>
            <span className="text-[11px] text-warm-white/40 self-center">Only when you're ready — never automatic.</span>
          </div>
        </div>
      )}

      {area.teaching.slug === "ruling-your-spirit" ? (
        <RulingReflectionPanel
          area={area}
          activity={walk.activity}
          submitting={busy}
          onSubmit={(detail) => walk.logPractice.mutate({ slug: area.teaching.slug, detail })}
        />
      ) : area.teaching.slug === "the-word" ? (
        <WordStudyPanel
          area={area}
          activity={walk.activity}
          submitting={busy}
          onLog={(detail) => walk.logPractice.mutate({ slug: area.teaching.slug, detail })}
          onSaveDetail={(detail) => walk.saveWordStudyDetail.mutate({ slug: area.teaching.slug, detail })}
        />
      ) : (area.archetype === "ladder" || area.archetype === "daily-vigilance" || area.archetype === "reflection") ? (
        <Button disabled={busy} onClick={() => walk.logPractice.mutate({ slug: area.teaching.slug })} className="bg-accent text-charcoal-black hover:bg-accent/90">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : primaryActionLabel(area)}
        </Button>
      ) : null}

      {area.archetype === "commitment" && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-warm-white/55">{p.committed ? "Your commitment" : "Record your commitment"}</label>
            <Textarea
              value={commitText}
              onChange={(e) => setCommitText(e.target.value)}
              placeholder="What are you committing to before God?"
              rows={3}
              className="bg-charcoal-black/60 border-warm-white/15 text-warm-white placeholder:text-warm-white/30"
            />
            <Button disabled={busy || !commitText.trim()} onClick={() => walk.recordCommitment.mutate({ slug: area.teaching.slug, text: commitText.trim() })} className="bg-accent text-charcoal-black hover:bg-accent/90">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : p.committed ? "Update commitment" : "Record commitment"}
            </Button>
          </div>
          {p.committed && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-warm-white/55">Milestones</label>
              {Array.isArray(p.milestones) && p.milestones.length > 0 && (
                <ul className="space-y-1.5">
                  {p.milestones.map((m: any, i: number) => (
                    <li key={i} className="flex items-center gap-2 text-[13px] text-warm-white/75">
                      <CheckCircle2 className="h-3.5 w-3.5 text-accent/70 shrink-0" /> {m.text}
                      <span className="text-warm-white/35 ml-auto">{m.at ? format(new Date(m.at), "MMM d") : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <Input value={milestone} onChange={(e) => setMilestone(e.target.value)} placeholder="Add a milestone…" className="bg-charcoal-black/60 border-warm-white/15 text-warm-white placeholder:text-warm-white/30" />
                <Button disabled={busy || !milestone.trim()} onClick={() => { walk.addMilestone.mutate({ slug: area.teaching.slug, text: milestone.trim() }); setMilestone(""); }} variant="outline" className="border-accent/30 text-warm-white hover:bg-accent/10 shrink-0">
                  Add
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {area.archetype === "reflection" && (() => {
        const w = weeksSinceReflection(area.progress as unknown as ReflectionProgress);
        return w && w > 1 ? <p className="mt-3 text-[12px] text-warm-white/50 italic">It's been a little while — whenever you're ready, He's glad to meet you here.</p> : null;
      })()}
    </Block>
  );
}

function Progression({ area }: { area: WalkArea }) {
  if (!area.rungs.length) return null;
  const current = Number((area.progress as any).current_level ?? 0);
  const isMethod = area.archetype === "ladder" && !area.escalating; // the-word
  return (
    <Block title={isMethod ? "The Study Method" : "The Progression"}>
      <ol className="space-y-3">
        {area.rungs.map((step, i) => {
          const active = area.escalating && i === current;
          const done = area.escalating && i < current;
          return (
            <li key={step.key || i} className={cn("rounded-xl border p-4", active ? "border-accent/40 bg-accent/5" : "border-warm-white/10")}>
              <div className="flex items-center gap-2">
                <span className={cn("h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0", done ? "bg-accent/20 text-accent" : active ? "bg-accent text-charcoal-black" : "bg-warm-white/10 text-warm-white/60")}>
                  {isMethod ? i + 1 : done ? "✓" : i + 1}
                </span>
                <p className={cn("font-medium", active ? "text-accent" : "text-warm-white/85")}>{step.title || `Step ${i + 1}`}</p>
                {active && <span className="ml-auto text-[10px] uppercase tracking-wider text-accent">Current rung</span>}
              </div>
              {step.detail_html && <AuthoredHtml html={step.detail_html} className="mt-2 pl-8" />}
            </li>
          );
        })}
      </ol>
    </Block>
  );
}

function Scriptures({ area }: { area: WalkArea }) {
  const refs = Array.isArray(area.teaching.scripture_anchor) ? area.teaching.scripture_anchor : [];
  if (!refs.length) return null;
  return (
    <Block title="Scripture Anchor">
      <div className="space-y-3">
        {refs.map((s, i) => (
          <div key={i} className="border-l-2 border-accent/40 pl-4 py-1">
            {s.text && <p className="font-display italic text-sm text-warm-white/85 leading-relaxed">"{s.text}"</p>}
            {s.reference && <p className="text-[11px] mt-1 text-accent font-medium">— {s.reference}</p>}
          </div>
        ))}
      </div>
    </Block>
  );
}

function Authored({ title, html }: { title: string; html?: string | null }) {
  if (!html || !html.replace(/<[^>]+>/g, "").trim()) return null;
  return (
    <Block title={title}>
      <AuthoredHtml html={html} />
    </Block>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-accent/15 bg-charcoal-black p-5">
      <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-accent/80 mb-3">{title}</h3>
      {children}
    </div>
  );
}
