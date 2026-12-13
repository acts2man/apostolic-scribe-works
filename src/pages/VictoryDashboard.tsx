import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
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

  // (b) What today asks of you. Every discipline with a recurring action — the
  // weekly ones included, because The Word is weekly and leaving it off made
  // the day look like two things instead of three. Still-due first, then what
  // is already done, greyed: the list keeps its shape as the day fills in.
  const practice = walk.areas.filter((a) => a.archetype !== "commitment");
  const dueToday = practice.filter((a) => !a.practicedThisPeriod);
  const done = practice.filter((a) => a.practicedThisPeriod);

  // (c) The keystone area names the line under the record link.
  const keystone = walk.areas.find((a) => a.teaching.is_keystone) ?? null;

  // (d) Days in the last four weeks with anything logged at all.
  const steadyDays = useMemo(() => {
    const cut = Date.now() - 28 * 86_400_000;
    return new Set(
      walk.activity
        .filter((a) => new Date(a.created_at).getTime() >= cut)
        .map((a) => new Date(a.created_at).toISOString().slice(0, 10)),
    ).size;
  }, [walk.activity]);

  const busy = walk.logPractice.isPending;

  return (
    <div className="mos-victory-home max-w-[1200px] mx-auto">
      {/* ─── (a) HERO — verse for today (full width, above the split) ─── */}
      <div>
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
      <div className="mt-7 flex items-start">
        <div className="flex-1 min-w-0 md:pr-6 space-y-10">
      {walk.isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
        </div>
      ) : (
        <>
          {/* ─── (b) TODAY'S PRACTICE ─── */}
          <section>
            <div className="mb-4">
              <SectionLabel className="mb-0">Today's practice</SectionLabel>
              <p className="mt-1 text-[13px] text-warm-white/50">
                {practice.length === 0
                  ? "Your areas are still loading."
                  : `${spell(practice.length)} thing${practice.length === 1 ? "" : "s"}, every day.`}
              </p>
            </div>
            {practice.length > 0 ? (
              <div className="rounded-2xl border border-accent/20 bg-charcoal-black divide-y divide-warm-white/5">
                {dueToday.map((a) => (
                  <button
                    key={a.teaching.slug}
                    onClick={() =>
                      a.teaching.slug === "ruling-your-spirit"
                        ? setReflectOpen(true)
                        : walk.logPractice.mutate({ slug: a.teaching.slug })
                    }
                    disabled={busy}
                    className="group w-full flex items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-warm-white/[0.03] disabled:opacity-60"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent shrink-0">
                      {areaIcon(a.teaching.slug, "h-4 w-4")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-warm-white leading-tight">{focusPrompt(a)}</p>
                      <p className="text-[12px] text-warm-white/50 truncate">{a.teaching.title}</p>
                    </div>
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-accent shrink-0" />
                    ) : (
                      <span className="text-[11px] uppercase tracking-[0.14em] text-warm-white/35 group-hover:text-accent transition-colors shrink-0">
                        Not yet
                      </span>
                    )}
                  </button>
                ))}
                {done.map((a) => (
                  <div key={a.teaching.slug} className="flex items-center gap-4 px-5 py-4 opacity-60">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent shrink-0">
                      {areaIcon(a.teaching.slug, "h-4 w-4")}
                    </div>
                    <p className="min-w-0 flex-1 font-medium text-warm-white leading-tight truncate">
                      {a.teaching.title}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-accent shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {a.cadence === "weekly" ? "This week" : "Done"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-accent/20 bg-charcoal-black p-5">
                <p className="text-sm text-warm-white/80">
                  Your areas haven't loaded yet.
                </p>
              </div>
            )}
            {practice.length > 0 && dueToday.length === 0 && (
              <p className="mt-3 text-[13px] text-warm-white/55">
                Everything set for today is done — beautifully steady. Rest in it; He honors a
                faithful walk.
              </p>
            )}
          </section>

          {/* ─── (c) WHAT YOU'RE STANDING AGAINST ─── */}
          <section>
            <SectionLabel>What you're standing against</SectionLabel>
            {activeBattles.length > 0 ? (
              <div className="space-y-3">
                {activeBattles.slice(0, 2).map((b: VictoryBattle) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-accent/20 bg-charcoal-black p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Swords className="h-4 w-4 text-accent shrink-0" />
                      <p className="font-medium text-warm-white">{battleName(b)}</p>
                    </div>
                    <p className="mt-2 text-[13px] text-warm-white/55">
                      Named {formatDistanceToNow(new Date(b.created_at), { addSuffix: true })}.
                      Tell Michael how it's going and he'll keep the record.
                    </p>
                  </div>
                ))}
                {resolvedBattles.length > 0 && (
                  <p className="text-[12px] text-warm-white/45">
                    {resolvedBattles.length} already overcome — every one a testimony of His
                    faithfulness.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-accent/20 bg-charcoal-black p-5">
                <p className="text-sm text-warm-white/80">
                  Nothing named yet. Tell Michael what you're facing — He fights for you, and
                  Michael will keep it here.
                </p>
              </div>
            )}
          </section>

          {/* ─── (d) THE RECORD — a line, not a wall of cards ─── */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <SectionLabel className="mb-0">Your walk</SectionLabel>
              <button
                onClick={() => navigate("/victory/walk")}
                className="inline-flex items-center gap-1 text-[12px] text-accent hover:text-accent/80"
              >
                Open My Walk <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              onClick={() => navigate("/victory/walk")}
              className="w-full text-left rounded-2xl border border-accent/20 bg-charcoal-black p-5 transition-colors hover:border-accent/40"
            >
              <p className="font-display text-xl text-warm-white">
                {steadyDays} {steadyDays === 1 ? "day" : "days"} in the last four weeks
              </p>
              <p className="mt-1.5 text-[13px] text-warm-white/55">
                {keystone
                  ? `${keystone.teaching.title} is the one you said carries the rest.`
                  : "Where the ground is holding, and where it isn't."}
              </p>
            </button>
          </section>
        </>
      )}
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

/** Small counts read better as words in a sentence. */
function spell(n: number): string {
  return ["no", "One", "Two", "Three", "Four", "Five", "Six", "Seven"][n] ?? String(n);
}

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

// One-tap prompt label for a daily focus area.
function focusPrompt(a: WalkArea): string {
  if (a.archetype === "daily-vigilance") return "Keep today's watch";
  if (a.archetype === "ladder") return a.escalating ? "Log today's prayer" : "Log today's study";
  if (a.archetype === "reflection") return "Take a moment to reflect";
  return `Tend ${a.teaching.title}`;
}

/** A battle row as the Victory tables actually shape it. */
interface VictoryBattle {
  id: string;
  created_at: string;
  battle_name?: string | null;
  battle_area?: string | null;
  category?: string | null;
}

function battleName(b: VictoryBattle): string {
  return String(b.battle_name || b.battle_area || b.category || "A battle");
}
