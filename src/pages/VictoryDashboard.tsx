import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Star,
  ChevronRight,
  Swords,
  Sparkles,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  HandHeart,
  BookOpen,
  Footprints,
  Flame,
  ArrowRight,
  Compass,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import VictoryHero from "@/components/victory/VictoryHero";
import type { WarriorState } from "@/components/victory/WarriorVisual";
import { useVictoryWalk, type WalkArea } from "@/hooks/useVictoryWalk";
import { useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FiveGatesForm } from "@/components/victory/walk/RulingReflection";
import { useVictoryCompanion, CompanionDesktopDock } from "@/components/victory/companion/VictoryCompanion";

// KJV fallbacks — used only until the seeded area scripture anchors load.
const DAILY_VERSES = [
  { ref: "Romans 8:37", text: "Nay, in all these things we are more than conquerors through him that loved us." },
  { ref: "1 John 5:4", text: "For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith." },
  { ref: "2 Corinthians 2:14", text: "Now thanks be unto God, which always causeth us to triumph in Christ." },
  { ref: "Philippians 4:13", text: "I can do all things through Christ which strengtheneth me." },
  { ref: "Isaiah 41:10", text: "Fear thou not; for I am with thee: be not dismayed; for I am thy God." },
  { ref: "Psalm 34:17", text: "The righteous cry, and the LORD heareth, and delivereth them out of all their troubles." },
  { ref: "James 4:7", text: "Submit yourselves therefore to God. Resist the devil, and he will flee from you." },
];

export default function VictoryDashboard() {
  const navigate = useNavigate();
  const walk = useVictoryWalk();
  const { activeBattles, resolvedBattles } = useVictoryBattles();
  const { isMobile, desktopOpen } = useVictoryCompanion();
  const [reflectOpen, setReflectOpen] = useState(false);

  // (a) Verse for today — deterministic across the seeded area anchors, stable
  // per day and rotating daily. Falls back to the KJV set until areas load.
  const versePool = useMemo(() => {
    const fromAreas = walk.areas.flatMap((a) =>
      (Array.isArray(a.teaching.scripture_anchor) ? a.teaching.scripture_anchor : [])
        .filter((s) => s && s.reference && s.text)
        .map((s) => ({ ref: s.reference, text: s.text })),
    );
    return fromAreas.length > 0 ? fromAreas : DAILY_VERSES;
  }, [walk.areas]);
  const dayIndex = Math.floor(Date.now() / 86_400_000);
  const todayVerse = versePool[dayIndex % versePool.length];

  // Hero posture reads from the battle picture only — Home has no companion.
  const warriorState: WarriorState =
    activeBattles.length > 0 ? "engaged" : resolvedBattles.length > 0 ? "victory" : "idle";

  // (b) Today's focus — daily-cadence areas whose action isn't done yet today.
  const dueToday = walk.areas.filter(
    (a) => a.cadence === "daily" && !a.practicedThisPeriod && a.archetype !== "commitment",
  );

  // (c) Keystone first + elevated, then the rest — at a glance.
  const keystone = walk.areas.find((a) => a.teaching.is_keystone) ?? null;
  const rest = walk.areas.filter((a) => a !== keystone);

  // (d) Recent check-ins across all areas.
  const recent = walk.activity.slice(0, 5);
  const titleFor = (slug: string) =>
    walk.areas.find((a) => a.teaching.slug === slug)?.teaching.title ?? "your walk";

  const goArea = (slug: string) => navigate(`/victory/walk?area=${slug}`);
  const busy = walk.logPractice.isPending;

  return (
    <div className="max-w-[1200px] mx-auto">
      {/* ─── (a) HERO — verse for today (full width, above the split) ─── */}
      <div className="pt-8">
        <VictoryHero
          label="Victory Assistant"
          title="Walk in Victory"
          subtitle="A scripture-first space for overcoming life's battles and growing in strength."
          warriorState={warriorState}
          scripture={todayVerse}
          warriorHeight="h-[460px]"
          brightness={1.15}
          scale={1.05}
        />
      </div>

      {/* Mobile-only entry to the guide (desktop has it first in the sidebar) */}
      <button
        onClick={() => navigate("/victory/getting-started")}
        className="md:hidden mt-6 w-full flex items-center gap-3 rounded-2xl border border-accent/25 bg-charcoal-black p-4 text-left transition-colors hover:border-accent/40"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent shrink-0">
          <Compass className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-warm-white">New to Victory? Start with the guide</p>
          <p className="text-[12px] text-warm-white/50">How everything works, and how to begin.</p>
        </div>
        <ArrowRight className="h-4 w-4 text-accent/70 shrink-0" />
      </button>

      {/* Below the hero: page content on the left, Michael docked on the right */}
      <div className="mt-10 flex items-start">
        <div className="flex-1 min-w-0 md:pr-6 space-y-10">
      {walk.isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
        </div>
      ) : (
        <>
          {/* ─── (b) TODAY'S FOCUS ─── */}
          <section>
            <SectionLabel>Today's Focus</SectionLabel>
            {dueToday.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {dueToday.map((a) => (
                  <button
                    key={a.teaching.slug}
                    onClick={() =>
                      a.teaching.slug === "ruling-your-spirit"
                        ? setReflectOpen(true)
                        : walk.logPractice.mutate({ slug: a.teaching.slug })
                    }
                    disabled={busy}
                    className="group flex items-center gap-3 rounded-2xl border border-accent/20 bg-charcoal-black p-4 text-left transition-colors hover:border-accent/40 disabled:opacity-60"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent shrink-0">
                      {areaIcon(a.teaching.slug)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-warm-white leading-tight">{focusPrompt(a)}</p>
                      <p className="text-[12px] text-warm-white/50 truncate">{a.teaching.title}</p>
                    </div>
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-accent shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-warm-white/25 group-hover:text-accent transition-colors shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-accent/20 bg-charcoal-black p-5">
                <p className="text-sm text-warm-white/80">
                  Everything set for today is done — beautifully steady. Rest in it; He honors a
                  faithful walk.
                </p>
              </div>
            )}
          </section>

          {/* ─── (c) MY WALK AT A GLANCE ─── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <SectionLabel className="mb-0">My Walk at a Glance</SectionLabel>
              <button
                onClick={() => navigate("/victory/walk")}
                className="inline-flex items-center gap-1 text-[12px] text-accent hover:text-accent/80"
              >
                Open My Walk <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-4">
              {keystone && (
                <GlanceCard area={keystone} keystone onOpen={() => goArea(keystone.teaching.slug)} />
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {rest.map((a) => (
                  <GlanceCard key={a.teaching.slug} area={a} onOpen={() => goArea(a.teaching.slug)} />
                ))}
              </div>
            </div>
          </section>

          {/* ─── (d) RECENT CHECK-INS ─── */}
          <section>
            <SectionLabel>Recent Check-ins</SectionLabel>
            {recent.length > 0 ? (
              <div className="rounded-2xl border border-accent/15 bg-charcoal-black divide-y divide-warm-white/5">
                {recent.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 px-5 py-3">
                    <CheckCircle2 className="h-4 w-4 text-accent/70 shrink-0" />
                    <p className="text-[13px] text-warm-white/80 flex-1 min-w-0 truncate">
                      {phraseActivity(e.event_type, titleFor(e.area_slug))}
                    </p>
                    <span className="text-[11px] text-warm-white/35 shrink-0">
                      {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-accent/15 bg-charcoal-black p-5">
                <p className="text-sm text-warm-white/70">
                  Your walk is fresh — your first step will show up here.
                </p>
              </div>
            )}
          </section>
        </>
      )}

      {/* ─── (e) BATTLES ─── */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <SectionLabel className="mb-0">Battles</SectionLabel>
          <button
            onClick={() => navigate("/victory/battles")}
            className="inline-flex items-center gap-1 text-[12px] text-accent hover:text-accent/80"
          >
            My Battles <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        {activeBattles.length > 0 || resolvedBattles.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-accent/20 bg-charcoal-black p-5">
              <div className="flex items-center gap-2 mb-2">
                <Swords className="h-4 w-4 text-accent" />
                <span className="text-[10px] uppercase tracking-[0.2em] text-warm-white/45">Active</span>
              </div>
              <p className="font-display text-3xl text-warm-white">{activeBattles.length}</p>
              {activeBattles[0] && (
                <p className="text-[12px] text-warm-white/55 mt-1 truncate">
                  Most recent: {battleName(activeBattles[0])}
                </p>
              )}
              <Button
                size="sm"
                onClick={() => navigate("/victory/battles")}
                className="mt-4 bg-accent text-charcoal-black hover:bg-accent/90"
              >
                {activeBattles.length > 0 ? "Continue fighting" : "Name a battle"}
              </Button>
            </div>
            <div className="rounded-2xl border border-accent/15 bg-charcoal-black p-5">
              <div className="flex items-center gap-2 mb-2">
                <Star className="h-4 w-4 text-accent" />
                <span className="text-[10px] uppercase tracking-[0.2em] text-warm-white/45">
                  Battles won
                </span>
              </div>
              <p className="font-display text-3xl text-warm-white">{resolvedBattles.length}</p>
              <p className="text-[12px] text-warm-white/55 mt-1">
                Every one a testimony of His faithfulness.
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-accent/20 bg-charcoal-black p-6">
            <p className="text-sm text-warm-white/80 mb-3">
              No battle named yet. When you're ready, name what you're facing — He fights for you.
            </p>
            <Button
              size="sm"
              onClick={() => navigate("/victory/battles")}
              className="bg-accent text-charcoal-black hover:bg-accent/90"
            >
              Name a battle
            </Button>
          </div>
        )}
      </section>
        </div>
        {!isMobile && desktopOpen && <CompanionDesktopDock />}
      </div>

      {/* Ruling Your Spirit — evening reflection captures the five gates */}
      <Dialog open={reflectOpen} onOpenChange={setReflectOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto bg-charcoal-black border-accent/20 text-warm-white">
          <DialogHeader>
            <DialogTitle className="text-warm-white">Ruling Your Spirit — Evening Reflection</DialogTitle>
          </DialogHeader>
          <FiveGatesForm
            submitting={busy}
            onSubmit={(detail) =>
              walk.logPractice.mutate(
                { slug: "ruling-your-spirit", detail },
                { onSuccess: () => setReflectOpen(false) },
              )
            }
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ───── Helpers ───── */

function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h2
      className={cn(
        "text-[11px] uppercase tracking-[0.2em] font-medium text-muted-foreground mb-4",
        className,
      )}
    >
      {children}
    </h2>
  );
}

function GlanceCard({
  area,
  keystone,
  onOpen,
}: {
  area: WalkArea;
  keystone?: boolean;
  onOpen: () => void;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      onClick={onOpen}
      className={cn(
        "group w-full text-left rounded-2xl border bg-charcoal-black transition-colors",
        keystone ? "border-accent/30 p-6" : "border-accent/15 p-5 hover:border-accent/30",
      )}
      style={keystone ? { boxShadow: "0 24px 60px -24px hsl(var(--gold) / 0.25)" } : undefined}
    >
      {keystone && (
        <div className="flex items-center gap-1 mb-3 text-[10px] uppercase tracking-[0.2em] font-semibold text-accent">
          <Star className="h-3 w-3" /> Keystone
        </div>
      )}
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex items-center justify-center rounded-lg text-accent shrink-0",
            keystone ? "h-12 w-12 bg-accent/15" : "h-10 w-10 bg-accent/10",
          )}
        >
          {areaIcon(area.teaching.slug, keystone ? "h-6 w-6" : "h-5 w-5")}
        </div>
        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "font-semibold text-warm-white leading-tight flex items-center gap-1.5",
              keystone && "font-display text-xl",
            )}
          >
            {area.teaching.title}
            <ChevronRight className="h-3.5 w-3.5 text-warm-white/25 group-hover:text-accent transition-colors" />
          </h3>
          <p className="text-[12px] text-accent/85 mt-0.5">{glanceSummary(area)}</p>
        </div>
        {area.practicedThisPeriod && (
          <span className="inline-flex items-center gap-1 text-[10px] text-accent/80 shrink-0">
            <CheckCircle2 className="h-3.5 w-3.5" /> {area.cadence === "weekly" ? "This week" : "Today"}
          </span>
        )}
      </div>
    </motion.button>
  );
}

function areaIcon(slug: string, className = "h-5 w-5") {
  switch (slug) {
    case "ruling-your-spirit":
      return <ShieldCheck className={className} />;
    case "prayer":
      return <HandHeart className={className} />;
    case "the-word":
      return <BookOpen className={className} />;
    case "ministry":
      return <Sparkles className={className} />;
    case "submission":
      return <Footprints className={className} />;
    default:
      return <Flame className={className} />;
  }
}

// Compact, glanceable progress line per archetype.
function glanceSummary(a: WalkArea): string {
  const p: any = a.progress;
  switch (a.archetype) {
    case "ladder":
      if (a.escalating) {
        return a.rungs[p.current_level]?.title || `Level ${(p.current_level ?? 0) + 1}`;
      }
      return `${p.total_practices ?? 0} chapter${(p.total_practices ?? 0) === 1 ? "" : "s"} studied`;
    case "daily-vigilance":
      return `${p.current_streak ?? 0}-day watch`;
    case "commitment":
      return p.committed ? "Committed" : "Not yet committed";
    case "reflection":
      return `${p.cycles_completed ?? 0} cycle${(p.cycles_completed ?? 0) === 1 ? "" : "s"}`;
    default:
      return "";
  }
}

// One-tap prompt label for a daily focus area.
function focusPrompt(a: WalkArea): string {
  if (a.archetype === "daily-vigilance") return "Keep today's watch";
  if (a.archetype === "ladder") return a.escalating ? "Log today's prayer" : "Log today's study";
  if (a.archetype === "reflection") return "Take a moment to reflect";
  return `Tend ${a.teaching.title}`;
}

// Warm phrasing for a recent activity row.
function phraseActivity(eventType: string, areaTitle: string): string {
  switch (eventType) {
    case "practice":
      return `Showed up for ${areaTitle}`;
    case "reflection":
      return `Reflected in ${areaTitle}`;
    case "level_up":
      return `Stepped up in ${areaTitle}`;
    case "commitment":
      return `Made a commitment in ${areaTitle}`;
    case "milestone":
      return `Marked a milestone in ${areaTitle}`;
    default:
      return `Tended ${areaTitle}`;
  }
}

function battleName(b: any): string {
  return String(b?.battle_name || b?.battle_area || b?.category || "A battle");
}
