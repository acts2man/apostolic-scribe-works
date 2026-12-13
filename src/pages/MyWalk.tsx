import { useMemo } from "react";
import { Flame, Swords, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import HubHero from "@/components/victory/HubHero";
import MyWalkAreas from "@/components/victory/walk/MyWalkAreas";
import { BackButton } from "@/components/shared/BackButton";
import { useVictoryWalk, type WalkArea, type AreaActivity } from "@/hooks/useVictoryWalk";
import { useVictoryBattles } from "@/hooks/useVictoryAssistant";
import LoadFailed from "@/components/LoadFailed";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;
const WEEKS = 8;
const DAYS = WEEKS * 7;

type Ground = "holding" | "mixed" | "losing";

interface Lane {
  area: WalkArea;
  days: boolean[];
  kept: number;
  expected: number;
  ground: Ground;
}

/**
 * My Walk — the record.
 *
 * Five tabs (My Plan, Prayer Builder, Journal, Insights, Breakthroughs) became
 * one page. Prayer Builder and Journal had zero rows between them in eight
 * months; Insights and Breakthroughs were two readings of the same activity log.
 *
 * It is not a scoreboard. It is evidence: a lane per discipline across the last
 * eight weeks, read back in a sentence, then where the ground is holding and
 * where it isn't.
 */
export default function MyWalk() {
  const walk = useVictoryWalk();
  const { activeBattles, resolvedBattles } = useVictoryBattles();

  const lanes = useMemo(
    () => buildLanes(walk.areas, walk.activity),
    [walk.areas, walk.activity],
  );
  const milestones = walk.activity.filter((a) => a.event_type === "milestone").slice(0, 6);

  if (walk.error) {
    return (
      <div className="max-w-[1200px] mx-auto">
        <LoadFailed what="your walk" error={walk.error} onRetry={() => void walk.refetch()} />
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-8">
      <BackButton className="mb-2" />
      <div className="pt-4">
        <HubHero
          label="Victory Assistant"
          title="My Walk"
          subtitle="The record of the work — where the ground is holding, and where it isn't."
        />
      </div>

      {walk.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-accent/60" />
        </div>
      ) : (
        <>
          {/* ── The last eight weeks: one lane per discipline ── */}
          <section className="rounded-2xl border border-accent/20 bg-charcoal-black p-6 md:p-7">
            <p className="text-[11px] uppercase tracking-[0.16em] text-accent font-semibold">
              The last eight weeks
            </p>
            <h2 className="mt-2 font-display text-xl md:text-2xl text-warm-white leading-snug max-w-[46ch]">
              {readback(lanes)}
            </h2>

            {lanes.length > 0 ? (
              <div className="mt-6 space-y-5">
                {lanes.map((lane) => (
                  <LaneRow key={lane.area.teaching.slug} lane={lane} />
                ))}
              </div>
            ) : (
              <p className="mt-5 text-[13px] text-warm-white/55">
                Nothing logged yet. The first time you pray, read, or tell Michael how your
                spirit is, it starts showing up here.
              </p>
            )}
          </section>

          {/* ── Where the ground is holding ── */}
          {lanes.length > 0 && (
            <section>
              <SectionLabel>Where the ground is holding</SectionLabel>
              <div className="rounded-2xl border border-accent/15 bg-charcoal-black divide-y divide-warm-white/5">
                {lanes.map((lane) => (
                  <div
                    key={lane.area.teaching.slug}
                    className="flex items-center gap-4 px-5 py-4"
                  >
                    <p className="min-w-0 flex-1 text-sm text-warm-white truncate">
                      {lane.area.teaching.title}
                    </p>
                    <GroundChip ground={lane.ground} />
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[12px] text-warm-white/45">
                Drawn from what you log and what you tell Michael — not from a form you fill in.
              </p>
            </section>
          )}

          {/* ── What you're standing against ── */}
          <section>
            <SectionLabel>What you're standing against</SectionLabel>
            {activeBattles.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {activeBattles.map((b: VictoryBattleRow) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-accent/20 bg-charcoal-black p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Swords className="h-4 w-4 text-accent shrink-0" />
                      <p className="font-medium text-warm-white">{battleName(b)}</p>
                    </div>
                    <p className="mt-2 text-[13px] text-warm-white/55">
                      Since {formatDistanceToNow(new Date(b.created_at), { addSuffix: true })}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-accent/15 bg-charcoal-black p-5">
                <p className="text-sm text-warm-white/70">
                  Nothing named right now. Tell Michael what you're up against and he'll keep it
                  here.
                </p>
              </div>
            )}
            {resolvedBattles.length > 0 && (
              <p className="mt-3 text-[12px] text-warm-white/45">
                {resolvedBattles.length} already overcome.
              </p>
            )}
          </section>

          {/* ── Breakthroughs ── */}
          {milestones.length > 0 && (
            <section>
              <SectionLabel>Breakthroughs</SectionLabel>
              <div className="rounded-2xl border border-accent/15 bg-charcoal-black divide-y divide-warm-white/5">
                {milestones.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Flame className="h-4 w-4 text-accent/70 shrink-0" />
                    <p className="text-[13px] text-warm-white/80 flex-1 min-w-0">
                      {milestoneText(m)}
                    </p>
                    <span className="text-[11px] text-warm-white/35 shrink-0">
                      {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[12px] text-warm-white/45">
                Logged when you say it to Michael. He keeps these so you can see them later.
              </p>
            </section>
          )}

          {/* ── The areas themselves ── */}
          <section>
            <SectionLabel>Your areas</SectionLabel>
            <MyWalkAreas />
          </section>
        </>
      )}
    </div>
  );
}

/* ───── One lane per discipline ───── */

function LaneRow({ lane }: { lane: Lane }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-warm-white truncate">
          {lane.area.teaching.title}
        </p>
        <p className="text-[11px] text-warm-white/45 shrink-0 tabular-nums">
          {lane.kept} of {lane.expected}
        </p>
      </div>
      {/* 56 days, oldest on the left. A filled mark is a day it happened. */}
      <div className="mt-2 flex gap-[3px]">
        {lane.days.map((on, i) => (
          <span
            key={i}
            className={cn(
              "h-[18px] flex-1 min-w-0 rounded-[3px]",
              on ? "bg-accent" : "bg-warm-white/[0.07]",
            )}
          />
        ))}
      </div>
    </div>
  );
}

function GroundChip({ ground }: { ground: Ground }) {
  const label =
    ground === "holding" ? "Holding" : ground === "mixed" ? "Mixed" : "Losing ground";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 shrink-0 rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.12em] font-semibold",
        ground === "holding" && "bg-accent/15 text-accent",
        ground === "mixed" && "bg-warm-white/[0.07] text-warm-white/70",
        ground === "losing" && "bg-warm-white/[0.04] text-warm-white/45",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          ground === "holding" && "bg-accent",
          ground === "mixed" && "bg-warm-white/45",
          ground === "losing" && "bg-warm-white/25",
        )}
      />
      {label}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 text-[11px] uppercase tracking-[0.16em] text-accent font-semibold">
      {children}
    </p>
  );
}

/* ───── Reading the record ───── */

function buildLanes(areas: WalkArea[], activity: AreaActivity[]): Lane[] {
  // Commitments have no recurring action, so there is no lane to draw for them.
  const tracked = areas.filter((a) => a.archetype !== "commitment");
  if (tracked.length === 0) return [];

  const today = new Date().setHours(0, 0, 0, 0);
  const bySlug = new Map<string, Set<string>>();
  for (const e of activity) {
    const key = new Date(e.created_at).toISOString().slice(0, 10);
    const set = bySlug.get(e.area_slug) ?? new Set<string>();
    set.add(key);
    bySlug.set(e.area_slug, set);
  }

  return tracked.map((area) => {
    const hit = bySlug.get(area.teaching.slug) ?? new Set<string>();
    const days: boolean[] = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      days.push(hit.has(new Date(today - i * DAY).toISOString().slice(0, 10)));
    }
    const kept = days.filter(Boolean).length;
    // A weekly discipline is asked for eight times across eight weeks; a daily
    // one, every day. The ratio is what "holding" means — not a raw count.
    const expected = area.cadence === "weekly" ? WEEKS : DAYS;
    const ratio = kept / expected;
    const ground: Ground = ratio >= 0.7 ? "holding" : ratio >= 0.3 ? "mixed" : "losing";
    return { area, days, kept, expected, ground };
  });
}

/** The eight weeks in a sentence, so the grid does not have to be decoded. */
function readback(lanes: Lane[]): string {
  if (lanes.length === 0) return "Nothing on the record yet.";
  const holding = lanes.filter((l) => l.ground === "holding");
  const losing = lanes.filter((l) => l.ground === "losing");
  const name = (l: Lane) => l.area.teaching.title;

  if (holding.length === lanes.length) return "Everything has held these eight weeks.";
  if (losing.length === lanes.length)
    return "Nothing has held yet. One day on the record is where it starts.";
  if (holding.length > 0 && losing.length > 0)
    return `${list(holding.map(name))} ${holding.length === 1 ? "has" : "have"} held. ${list(
      losing.map(name),
    )} ${losing.length === 1 ? "is" : "are"} where you're losing ground.`;
  if (holding.length > 0)
    return `${list(holding.map(name))} ${holding.length === 1 ? "has" : "have"} held. The rest is mixed.`;
  return `${list(losing.map(name))} ${losing.length === 1 ? "is" : "are"} where you're losing ground.`;
}

function list(items: string[]): string {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function milestoneText(m: AreaActivity): string {
  const d = m.detail;
  const text = d && (typeof d.text === "string" ? d.text : typeof d.said === "string" ? d.said : null);
  return text ?? "A step forward";
}

/** A battle row as the Victory tables actually shape it. */
interface VictoryBattleRow {
  id: string;
  created_at: string;
  battle_name?: string | null;
  battle_area?: string | null;
  category?: string | null;
}

function battleName(b: VictoryBattleRow): string {
  return String(b.battle_name || b.battle_area || b.category || "A battle");
}
