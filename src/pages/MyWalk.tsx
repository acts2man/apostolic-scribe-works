import { useMemo } from "react";
import { Flame, Swords, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import HubHero from "@/components/victory/HubHero";
import MyWalkAreas from "@/components/victory/walk/MyWalkAreas";
import { BackButton } from "@/components/shared/BackButton";
import { useVictoryWalk } from "@/hooks/useVictoryWalk";
import { useVictoryBattles } from "@/hooks/useVictoryAssistant";
import LoadFailed from "@/components/LoadFailed";
import { cn } from "@/lib/utils";

/**
 * My Walk — the record.
 *
 * This was five tabs: My Plan, Prayer Builder, Journal, Insights, Breakthroughs.
 * Prayer Builder and Journal had zero rows between them in eight months, and
 * Insights and Breakthroughs were two readings of the same activity log. It is
 * one page now: how the last weeks have gone, what you are standing against,
 * and the areas themselves.
 */
export default function MyWalk() {
  const walk = useVictoryWalk();
  const { activeBattles, resolvedBattles } = useVictoryBattles();

  /** One square per day for the last eight weeks, filled where something happened. */
  const days = useMemo(() => {
    const byDay = new Set(
      walk.activity.map((a) => new Date(a.created_at).toISOString().slice(0, 10)),
    );
    const out: { key: string; on: boolean }[] = [];
    for (let i = 55; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
      out.push({ key: d, on: byDay.has(d) });
    }
    return out;
  }, [walk.activity]);

  const activeDays = days.filter((d) => d.on).length;
  const milestones = walk.activity.filter((a) => a.event_type === "milestone").slice(0, 6);

  if (walk.error) {
    return (
      <div className="max-w-[1200px] mx-auto">
        <LoadFailed what="your walk" error={walk.error} onRetry={() => void walk.refetch()} />
      </div>
    );
  }

  return (
    <div className="mos-victory-surface max-w-[1200px] mx-auto space-y-8">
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
          {/* The last eight weeks */}
          <section className="rounded-2xl border border-accent/20 bg-charcoal-black p-6">
            <p className="text-[11px] uppercase tracking-[0.16em] text-accent font-semibold">
              The last eight weeks
            </p>
            <h2 className="mt-2 text-lg font-semibold text-warm-white">
              {activeDays} {activeDays === 1 ? "day" : "days"} you showed up
            </h2>
            <div className="mt-4 flex flex-wrap gap-[5px]">
              {days.map((d) => (
                <span
                  key={d.key}
                  title={d.key}
                  className={cn(
                    "h-[15px] w-[15px] rounded-[4px]",
                    d.on ? "bg-accent" : "bg-warm-white/10",
                  )}
                />
              ))}
            </div>
            <p className="mt-4 text-[13px] text-warm-white/55">
              Each square is a day. Filled means you prayed, read, or answered for your spirit.
            </p>
          </section>

          {/* What you're standing against */}
          <section>
            <SectionLabel>What you're standing against</SectionLabel>
            {activeBattles.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {activeBattles.map((b: { id: string; title?: string; name?: string; created_at: string }) => (
                  <div key={b.id} className="rounded-2xl border border-accent/20 bg-charcoal-black p-5">
                    <div className="flex items-center gap-2.5">
                      <Swords className="h-4 w-4 text-accent shrink-0" />
                      <p className="font-medium text-warm-white">{b.title ?? b.name ?? "Current battle"}</p>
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
                  Nothing named right now. Tell Michael what you're up against and he'll keep it here.
                </p>
              </div>
            )}
            {resolvedBattles.length > 0 && (
              <p className="mt-3 text-[12px] text-warm-white/45">
                {resolvedBattles.length} already overcome.
              </p>
            )}
          </section>

          {/* Breakthroughs */}
          {milestones.length > 0 && (
            <section>
              <SectionLabel>Breakthroughs</SectionLabel>
              <div className="rounded-2xl border border-accent/15 bg-charcoal-black divide-y divide-warm-white/5">
                {milestones.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Flame className="h-4 w-4 text-accent/70 shrink-0" />
                    <p className="text-[13px] text-warm-white/80 flex-1 min-w-0">
                      {typeof m.detail === "string" ? m.detail : "A step forward"}
                    </p>
                    <span className="text-[11px] text-warm-white/35 shrink-0">
                      {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* The areas themselves */}
          <section>
            <SectionLabel>Your areas</SectionLabel>
            <MyWalkAreas />
          </section>
        </>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 text-[11px] uppercase tracking-[0.16em] text-accent font-semibold">
      {children}
    </p>
  );
}
