import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Sparkles,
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

  // (b) What today asks of you: the daily disciplines, plus the weekly study,
  // because The Word is authored weekly and leaving it out made a day meant to
  // be three things show two. A weekly reflection is not a daily ask, so it
  // stays off this list and lives on My Walk.
  const practice = walk.areas.filter(
    (a) =>
      a.archetype !== "commitment" &&
      (a.cadence === "daily" || a.archetype === "ladder"),
  );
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
    <div className="mos-victory-home max-w-[1240px] mx-auto">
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
        className="md:hidden mos-vic-panel mt-6 w-full flex items-center gap-3 text-left"
      >
        <Compass className="h-4 w-4 text-[#a4874c] shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-[#2a2f37]">
            New to Victory? Start with the guide
          </span>
          <span className="block text-[12px] text-[#9aa0a7]">
            How everything works, and how to begin.
          </span>
        </span>
        <ArrowRight className="h-4 w-4 text-[#a4874c] shrink-0" />
      </button>

      {/* Below the hero: the day on the left, Michael beside it on the right */}
      <div className="mt-7 mos-vic-split">
        <div className="min-w-0 space-y-6">
          {walk.isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-6 w-6 animate-spin text-[#c0a169]" />
            </div>
          ) : (
            <>
              {/* ── Today's practice ── */}
              <section className="mos-vic-panel">
                <p className="mos-eyebrow">Today's practice</p>
                <h2>
                  {practice.length === 0
                    ? "Your areas are still loading"
                    : `${spell(practice.length)} thing${practice.length === 1 ? "" : "s"}, every day`}
                </h2>

                {practice.length > 0 && (
                  <div className="mos-vic-tasks">
                    {dueToday.map((a) => (
                      <button
                        key={a.teaching.slug}
                        type="button"
                        className="mos-vic-task"
                        data-done={false}
                        disabled={busy}
                        onClick={() =>
                          a.teaching.slug === "ruling-your-spirit"
                            ? setReflectOpen(true)
                            : walk.logPractice.mutate({ slug: a.teaching.slug })
                        }
                      >
                        <span className="mos-vic-task-mark" />
                        <span className="mos-vic-task-body">
                          <strong>{focusPrompt(a)}</strong>
                          <span>{a.teaching.title}</span>
                        </span>
                        <span className="mos-vic-task-meta">
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "not yet"}
                        </span>
                      </button>
                    ))}
                    {done.map((a) => (
                      <div key={a.teaching.slug} className="mos-vic-task" data-done={true}>
                        <span className="mos-vic-task-mark">
                          <Check />
                        </span>
                        <span className="mos-vic-task-body">
                          <strong>{a.teaching.title}</strong>
                        </span>
                        <span className="mos-vic-task-meta">
                          {a.cadence === "weekly" ? "this week" : "done"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {practice.length > 0 && dueToday.length === 0 && (
                  <p className="mos-vic-panel-note">
                    Everything set for today is done — beautifully steady. Rest in it; He honors
                    a faithful walk.
                  </p>
                )}
              </section>

              {/* ── What you're standing against ── */}
              <section className="mos-vic-panel">
                <p className="mos-eyebrow">What you're standing against</p>
                <h2>
                  {activeBattles.length === 0
                    ? "Nothing named yet"
                    : battleName(activeBattles[0] as VictoryBattle)}
                </h2>
                {activeBattles.length === 0 ? (
                  <p>
                    Tell Michael what you're facing — He fights for you, and Michael will keep
                    it here.
                  </p>
                ) : (
                  <p>
                    Named{" "}
                    {formatDistanceToNow(new Date((activeBattles[0] as VictoryBattle).created_at), {
                      addSuffix: true,
                    })}
                    . Tell Michael how it's going and he'll keep the record.
                  </p>
                )}
                {resolvedBattles.length > 0 && (
                  <p className="mos-vic-panel-note">
                    {resolvedBattles.length} already overcome — every one a testimony of His
                    faithfulness.
                  </p>
                )}
              </section>

              {/* ── The record, in a line ── */}
              <button
                type="button"
                onClick={() => navigate("/victory/walk")}
                className="mos-vic-panel w-full text-left transition-colors hover:border-[#cdb791]"
              >
                <p className="mos-eyebrow">Your walk</p>
                <h2>
                  {steadyDays} {steadyDays === 1 ? "day" : "days"} in the last four weeks
                </h2>
                <p>
                  {keystone
                    ? `${keystone.teaching.title} is the one you said carries the rest.`
                    : "Where the ground is holding, and where it isn't."}
                </p>
              </button>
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
