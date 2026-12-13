import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Loader2, Flame, ArrowUpRight, BookOpen, HandHeart, Footprints,
  ShieldCheck, Sparkles, ChevronRight, ChevronDown, ChevronUp, Star, CheckCircle2,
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
import AreaLog from "@/components/victory/walk/AreaLog";

type Walk = ReturnType<typeof useVictoryWalk>;

export default function MyWalkAreas() {
  const walk = useVictoryWalk();
  // Home deep-links into a specific area via /victory/walk?area=<slug>.
  // The open area lives in the URL so My Walk can tell it is open and drop the
  // record sections, which were being printed under every single area.
  const [searchParams, setSearchParams] = useSearchParams();
  const openSlug = searchParams.get("area");
  const setOpenSlug = (slug: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set("area", slug);
    else next.delete("area");
    setSearchParams(next, { replace: true });
  };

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
    <div className="space-y-4">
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

/**
 * Where this area stands, in a sentence a person would say.
 *
 * The old version read "0-day watch · longest 0" and "0 cycles", which tells
 * you nothing and reads as a failing grade on a day you have not started yet.
 */
function progressSummary(a: WalkArea): string {
  const p: any = a.progress;
  const period = a.cadence === "weekly" ? "this week" : "today";

  if (a.archetype === "daily-vigilance") {
    const streak = p.current_streak ?? 0;
    if (a.practicedThisPeriod) {
      return streak > 1 ? `Kept today — ${streak} days running` : "Kept today";
    }
    return streak > 0 ? `Not yet today — ${streak} days running` : "Not yet today";
  }

  if (a.archetype === "ladder") {
    if (a.escalating) {
      const rung = a.rungs[p.current_level]?.title;
      const where = rung ? ` at ${rung.toLowerCase()}` : "";
      return a.practicedThisPeriod ? `Logged ${period}${where}` : `Not yet ${period}${where}`;
    }
    const total = p.total_practices ?? 0;
    if (a.practicedThisPeriod) return `Studied ${period}`;
    return total > 0
      ? `No chapter ${period} — ${total} studied so far`
      : `No chapter ${period} yet`;
  }

  if (a.archetype === "reflection") {
    if (a.practicedThisPeriod) return `Reflected ${period}`;
    const w = weeksSinceReflection(a.progress as unknown as ReflectionProgress);
    if (w && w > 1) return `${w} weeks since you last did`;
    return `Not yet ${period}`;
  }

  if (a.archetype === "commitment") {
    const count = p.milestones?.length ?? 0;
    if (!p.committed) return "Not yet committed";
    return count > 0
      ? `Committed — ${count} milestone${count === 1 ? "" : "s"}`
      : "Committed";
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
// Cream panels on the light surface, like the rest of the product. These were
// charcoal slabs, which made the one screen you open every day the heaviest in
// the app.

function KeystoneCard({ area, walk, onOpen }: { area: WalkArea; walk: Walk; onOpen: () => void }) {
  const busy = walk.logPractice.isPending;
  return (
    <div className="mos-vic-area is-keystone">
      <button onClick={onOpen} className="mos-vic-area-head" type="button">
        <span className="mos-vic-area-icon">{areaIcon(area.teaching.slug, "h-5 w-5")}</span>
        <span className="mos-vic-area-text">
          <span className="mos-vic-area-tag">
            <Star /> Keystone · the walls everything else sits inside
          </span>
          <strong>{area.teaching.title}</strong>
          {area.teaching.tagline && <span>{area.teaching.tagline}</span>}
        </span>
        <ChevronRight className="mos-vic-area-chev" />
      </button>
      <div className="mos-vic-area-foot">
        <p data-done={area.practicedThisPeriod}>{progressSummary(area)}</p>
        <Button
          size="sm"
          onClick={() => (actionNeedsDetail(area) ? onOpen() : runPrimary(area, walk))}
          disabled={busy}
          className="bg-[#232830] text-[#f4f3ee] hover:bg-[#2c323c]"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : primaryActionLabel(area)}
        </Button>
      </div>
    </div>
  );
}

function AreaCard({ area, walk, onOpen }: { area: WalkArea; walk: Walk; onOpen: () => void }) {
  const busy = walk.logPractice.isPending;
  return (
    <div className="mos-vic-area">
      <button onClick={onOpen} className="mos-vic-area-head" type="button">
        <span className="mos-vic-area-icon">{areaIcon(area.teaching.slug, "h-4 w-4")}</span>
        <span className="mos-vic-area-text">
          <strong>{area.teaching.title}</strong>
          {area.teaching.tagline && <span>{area.teaching.tagline}</span>}
        </span>
        <ChevronRight className="mos-vic-area-chev" />
      </button>
      <div className="mos-vic-area-foot">
        <p data-done={area.practicedThisPeriod}>{progressSummary(area)}</p>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => (actionNeedsDetail(area) ? onOpen() : runPrimary(area, walk))}
          disabled={busy}
          className="text-[#7d6436] hover:bg-[#f7f1e3] hover:text-[#5f4c27] px-3"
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
    <div className="mos-vic-detail space-y-4">
      <button onClick={onBack} type="button" className="mos-vic-back">
        <ArrowLeft /> All areas
      </button>

      {/* Header */}
      <div className="mos-vic-area is-keystone">
        <div className="mos-vic-area-head">
          <span className="mos-vic-area-icon">{areaIcon(t.slug, "h-5 w-5")}</span>
          <span className="mos-vic-area-text">
            {t.is_keystone && (
              <span className="mos-vic-area-tag">
                <Star /> Keystone
              </span>
            )}
            <strong>{t.title}</strong>
            {t.tagline && <span>{t.tagline}</span>}
          </span>
        </div>
      </div>

      {/* Progress + actions */}
      <ActionPanel area={area} walk={walk} />

      {/* The scripture this area stands on stays in view — it is the part
          people actually use. The rest of the teaching is reference. */}
      <Scriptures area={area} />
      <Teaching area={area} />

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

  const period = area.cadence === "weekly" ? "This week" : "Today";

  // Handing it to Michael opens him with the area already in hand.
  const tellMichael = (opener: string) => {
    window.dispatchEvent(
      new CustomEvent("victory:ask-michael", {
        detail: { text: `${opener} (${area.teaching.title})` },
      }),
    );
  };

  return (
    <Block title={period}>
      <p className="mos-vic-standing">{progressSummary(area)}</p>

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
        <AreaLog
          area={area}
          submitting={busy}
          onLog={(detail) => walk.logPractice.mutate({ slug: area.teaching.slug, detail })}
          onTellMichael={tellMichael}
        />
      ) : null}

      {area.archetype === "commitment" && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="mos-vic-log-label">{p.committed ? "What you committed to" : "What are you committing to?"}</label>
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
              <label className="mos-vic-log-label">What has come of it</label>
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
                <Input value={milestone} onChange={(e) => setMilestone(e.target.value)} placeholder="Something that happened — a person, a moment, a step" className="bg-charcoal-black/60 border-warm-white/15 text-warm-white placeholder:text-warm-white/30" />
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

/**
 * The teaching, in one place you open when you want it.
 *
 * The Why, the Principle, the Accountability and — for the Word — the study
 * method used to stack under every log form, five blocks of reading above a
 * single button. Worse, the method was printed here AND asked again as the
 * note fields below it. One control now, closed by default.
 */
function Teaching({ area }: { area: WalkArea }) {
  const [open, setOpen] = useState(false);
  const t = area.teaching;
  const hasProse =
    hasHtml(t.why_html) || hasHtml(t.principle_html) || hasHtml(t.accountability_html);
  // A ladder that escalates has rungs you climb, which is progress, not reading.
  // A method (the Word) is asked in the log itself, so it is not repeated here.
  const showRungs = area.escalating && area.rungs.length > 0;
  if (!hasProse && !showRungs) return null;

  return (
    <section className="mos-vic-panel">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mos-vic-teaching-toggle"
      >
        <span>
          <span className="mos-eyebrow">The teaching</span>
          <span>Why this area is here, and what it asks of you.</span>
        </span>
        {open ? <ChevronUp /> : <ChevronDown />}
      </button>

      {open && (
        <div className="mos-vic-teaching-body">
          {hasHtml(t.why_html) && <Part title="The why" html={t.why_html} />}
          {hasHtml(t.principle_html) && <Part title="The principle" html={t.principle_html} />}
          {showRungs && <Rungs area={area} />}
          {hasHtml(t.accountability_html) && (
            <Part title="The accountability" html={t.accountability_html} />
          )}
        </div>
      )}
    </section>
  );
}

function Part({ title, html }: { title: string; html?: string | null }) {
  return (
    <div>
      <p className="mos-vic-log-label">{title}</p>
      <AuthoredHtml html={html} />
    </div>
  );
}

/** Where you are on a ladder you climb — prayer's rungs. */
function Rungs({ area }: { area: WalkArea }) {
  const current = Number((area.progress as any).current_level ?? 0);
  return (
    <div>
      <p className="mos-vic-log-label">Where you are</p>
      <ol className="mos-vic-rungs">
        {area.rungs.map((step, i) => (
          <li key={step.key || i} data-state={i < current ? "done" : i === current ? "now" : "ahead"}>
            <span>{i < current ? "\u2713" : i + 1}</span>
            <div>
              <strong>{step.title || `Step ${i + 1}`}</strong>
              {step.detail_html && <AuthoredHtml html={step.detail_html} />}
            </div>
            {i === current && <em>You're here</em>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function hasHtml(html?: string | null): boolean {
  return !!html && !!html.replace(/<[^>]+>/g, "").trim();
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

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mos-vic-panel">
      <p className="mos-eyebrow mb-4">{title}</p>
      {children}
    </section>
  );
}
