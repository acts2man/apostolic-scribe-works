import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import HubHero from "@/components/victory/HubHero";
import MyWalkAreas from "@/components/victory/walk/MyWalkAreas";
import { BackButton } from "@/components/shared/BackButton";
import { useVictoryWalk, type WalkArea, type AreaActivity } from "@/hooks/useVictoryWalk";
import { useVictoryBattles } from "@/hooks/useVictoryAssistant";
import LoadFailed from "@/components/LoadFailed";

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
  // With an area open, the page is that area. The eight weeks, the ground and
  // what you're standing against belong to the landing screen, not under every
  // area you click into.
  const [searchParams] = useSearchParams();
  const areaOpen = !!searchParams.get("area");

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
    <div className="max-w-[900px] mx-auto space-y-7">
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
          {/* ── Your areas: the work itself, before the record of it ── */}
          <section>
            <p className="mos-eyebrow text-[#8d9299] mb-4">Your areas</p>
            <MyWalkAreas />
          </section>

          {!areaOpen && (
            <>
          {/* ── The last eight weeks: one lane per discipline ── */}
          <section className="mos-vic-panel">
            <p className="mos-eyebrow">The last eight weeks</p>
            <h2>{readback(lanes)}</h2>
            {lanes.length > 0 ? (
              <div className="mos-vic-lanes">
                {lanes.map((lane) => (
                  <div key={lane.area.teaching.slug}>
                    <div className="mos-vic-lane-head">
                      <strong>{lane.area.teaching.title}</strong>
                      <span>
                        {lane.kept} of {lane.expected}
                      </span>
                    </div>
                    <div className="mos-vic-lane-strip">
                      {lane.days.map((on, i) => (
                        <i key={i} className={on ? "on" : undefined} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p>
                Nothing logged yet. The first time you pray, read, or tell Michael how your
                spirit is, it starts showing up here.
              </p>
            )}
          </section>

          {/* ── Where the ground is holding ── */}
          {lanes.length > 0 && (
            <section className="mos-vic-panel">
              <p className="mos-eyebrow">Where the ground is holding</p>
              <h2>By what you're governing</h2>
              <div className="mt-5">
                {lanes.map((lane) => (
                  <div key={lane.area.teaching.slug} className="mos-vic-ground">
                    <p>{lane.area.teaching.title}</p>
                    <span className="mos-vic-chip" data-ground={lane.ground}>
                      <i />
                      {lane.ground === "holding"
                        ? "Holding"
                        : lane.ground === "mixed"
                          ? "Mixed"
                          : "Losing ground"}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mos-vic-panel-note">
                Drawn from what you log and what you tell Michael — not from a form you fill in.
              </p>
            </section>
          )}

          {/* ── What you're standing against ── */}
          <section className="mos-vic-panel">
            <p className="mos-eyebrow">What you're standing against</p>
            <h2>
              {activeBattles.length === 0
                ? "Nothing named right now"
                : activeBattles.map(battleName).join(" · ")}
            </h2>
            {activeBattles.length === 0 ? (
              <p>Tell Michael what you're up against and he'll keep it here.</p>
            ) : (
              <div className="mt-5">
                {activeBattles.map((b: VictoryBattleRow) => (
                  <div key={b.id} className="mos-vic-ground">
                    <p>{battleName(b)}</p>
                    <span className="text-[13px] text-[#a2a7ad] shrink-0">
                      Since {formatDistanceToNow(new Date(b.created_at), { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {resolvedBattles.length > 0 && (
              <p className="mos-vic-panel-note">{resolvedBattles.length} already overcome.</p>
            )}
          </section>

          {/* ── Breakthroughs ── */}
          {milestones.length > 0 && (
            <section className="mos-vic-panel">
              <p className="mos-eyebrow">Breakthroughs</p>
              <h2>What you've come through</h2>
              <div className="mt-5">
                {milestones.map((m) => (
                  <div key={m.id} className="mos-vic-ground">
                    <p>{milestoneText(m)}</p>
                    <span className="text-[13px] text-[#a2a7ad] shrink-0">
                      {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mos-vic-panel-note">
                Logged when you say it to Michael. He keeps these so you can see them later.
              </p>
            </section>
          )}

          {/* ── The areas themselves ── */}
            </>
          )}
        </>
      )}
    </div>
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
