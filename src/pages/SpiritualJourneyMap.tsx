import { motion } from "framer-motion";
import {
  Sprout, BookOpen, Mic2, Anchor, Calendar, ArrowRight,
  TrendingUp, Compass, Clock, GitFork, FileText, HandHeart,
  ChevronRight, Ungroup
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useJourneyMap, type JourneyEvent, type ActiveChallenge } from "@/hooks/useJourneyMap";
import { getDirectionLabel, type FormationCategories } from "@/hooks/useFormation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const categoryMeta: Record<string, { label: string; icon: React.ElementType }> = {
  consistency: { label: "Consistency", icon: Calendar },
  depth: { label: "Depth", icon: BookOpen },
  clarity: { label: "Clarity", icon: Mic2 },
  discipline: { label: "Discipline", icon: Anchor },
  victory: { label: "Victory", icon: Anchor },
  understanding: { label: "Understanding", icon: BookOpen },
  application: { label: "Application", icon: Sprout },
};

const eventIcons: Record<string, React.ElementType> = {
  study: BookOpen,
  sermon: Mic2,
  note: FileText,
  checkin: HandHeart,
  victory: TrendingUp,
  battle: GitFork,
};

export default function SpiritualJourneyMap() {
  const navigate = useNavigate();
  const { formation, timeline, activeChallenges, currentFocus, emphasisThemes } = useJourneyMap();
  const snapshot = formation.snapshot;
  const previousCategories = formation.previousCategories;

  const categories = (snapshot?.categories ?? {}) as unknown as Record<string, number>;
  const activeCategories = (Object.entries(categories) as [string, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div className="max-w-[1200px] mx-auto space-y-8">

      {/* ── Current Focus ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-accent/20 bg-charcoal-black p-7 text-warm-white"
        style={{ boxShadow: "0 24px 60px -20px hsl(var(--gold) / 0.25)" }}
      >
        <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(135deg, hsl(var(--gold) / 0.08) 0%, transparent 60%)" }} />
        <div className="relative flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-accent/15 flex items-center justify-center shrink-0">
            <Compass className="h-5 w-5 text-accent" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-accent/70 font-medium mb-1">Current Focus</p>
            <h1 className="text-xl font-display font-semibold tracking-tight">{currentFocus}</h1>
            {snapshot?.summaryText && (
              <p className="text-sm text-warm-white/50 mt-2 leading-relaxed max-w-xl">{snapshot.summaryText}</p>
            )}
          </div>
        </div>
      </motion.div>

      {/* ── What Has Been Emphasizing ── */}
      <section>
        <SectionHeader title="What Has Been Emphasizing" sub="Patterns that have been consistently showing up in your study, focus, and activity" />
        {emphasisThemes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-accent/10 p-6">
            <p className="text-sm text-charcoal-black/40 leading-relaxed">
              As you continue using Ministry OS, patterns in your study and growth will begin to appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {emphasisThemes.map((theme, i) => (
              <motion.div
                key={theme.title}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="bg-white rounded-2xl border border-accent/10 p-5 space-y-3 hover:border-accent/25 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                    <Ungroup className="h-4 w-4 text-accent" />
                  </div>
                  <h3 className="text-sm font-semibold text-charcoal-black">{theme.title}</h3>
                </div>
                <p className="text-xs text-charcoal-black/60 leading-relaxed">{theme.insight}</p>
                <div className="flex flex-wrap gap-1.5">
                  {theme.signals.map((sig, j) => (
                    <span key={j} className="px-2.5 py-1 rounded-lg bg-accent/5 border border-accent/10 text-[10px] font-medium text-charcoal-black/50">
                      {sig}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* ── Growth Areas Grid ── */}
      <section>
        <SectionHeader title="Growth Areas" sub="Where you're developing" />
        {activeCategories.length === 0 ? (
          <EmptyState text="Start engaging with the platform to see your growth areas appear here." />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {(Object.entries(categories) as [string, number][]).map(([key, value], i) => {
              const meta = categoryMeta[key];
              if (!meta) return null;
              const Icon = meta.icon;
              const prev = (previousCategories as unknown as Record<string, number> | null)?.[key] ?? 0;
              const trending = value > prev;

              return (
                <motion.div
                  key={key}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="bg-white rounded-2xl border border-accent/10 p-4 space-y-3 hover:border-accent/25 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-8 w-8 rounded-lg bg-accent/8 flex items-center justify-center">
                      <Icon className="h-3.5 w-3.5 text-accent" />
                    </div>
                    {trending && value > 0 && <TrendingUp className="h-3 w-3 text-accent/60" />}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-charcoal-black">{meta.label}</p>
                    <p className="text-[10px] text-charcoal-black/40 mt-0.5">{getDirectionLabel(value)}</p>
                  </div>
                  <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${value}%` }}
                      transition={{ duration: 0.8, delay: 0.15 }}
                      className="h-full rounded-full bg-accent/50"
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Middle Row: Formation Insights + Challenges ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Formation Insights */}
        <section>
          <SectionHeader title="Formation Insights" sub="What's being formed in you" />
          <div className="bg-white rounded-2xl border border-accent/10 p-6 space-y-4">
            {snapshot?.insights && snapshot.insights.length > 0 ? (
              snapshot.insights.slice(0, 4).map((insight, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-accent mt-2 shrink-0" />
                  <p className="text-sm text-charcoal-black/70 leading-relaxed">{insight}</p>
                </motion.div>
              ))
            ) : (
              <p className="text-sm text-charcoal-black/40">Engage with the platform this week to see insights here.</p>
            )}

            {/* Signals */}
            {snapshot?.signals && snapshot.signals.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-accent/8">
                {snapshot.signals.map((signal, i) => {
                  const Icon = categoryMeta[signal.category]?.icon ?? Sprout;
                  return (
                    <span key={i} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent/5 border border-accent/10 text-[10px] font-medium text-charcoal-black/60">
                      <Icon className="w-3 h-3 text-accent/60" />
                      {signal.label}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Current Challenges */}
        <section>
          <SectionHeader title="Current Challenges" sub="Areas you're working through" />
          <div className="bg-white rounded-2xl border border-accent/10 p-6 space-y-3">
            {activeChallenges.length === 0 ? (
              <p className="text-sm text-charcoal-black/40">No active challenges right now. That's a good sign.</p>
            ) : (
              activeChallenges.map((ch, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-charcoal-black/[0.02] border border-accent/8 group hover:border-accent/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center">
                      <GitFork className="h-3.5 w-3.5 text-accent/70" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-charcoal-black capitalize">{ch.category}</p>
                      <p className="text-[10px] text-charcoal-black/40">
                        Intensity: {ch.intensity}/10 · Started {new Date(ch.startedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[11px] text-accent hover:text-accent/80 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => navigate("/victory/checkin")}
                  >
                    Check in <ChevronRight className="h-3 w-3 ml-1" />
                  </Button>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* ── Journey Timeline ── */}
      <section>
        <SectionHeader title="Recent Journey" sub="Your path over the past two weeks" />
        <div className="bg-white rounded-2xl border border-accent/10 p-6">
          {timeline.length === 0 ? (
            <EmptyState text="Your journey log will appear here as you study, build, and engage." />
          ) : (
            <div className="relative pl-6 space-y-1">
              <div className="absolute left-[9px] top-2 bottom-2 w-px bg-accent/15" />
              {timeline.slice(0, 12).map((event, i) => {
                const Icon = eventIcons[event.type] ?? Sprout;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="relative flex items-start gap-3 py-2.5"
                  >
                    <div className="absolute -left-6 top-3 h-[18px] w-[18px] rounded-full bg-white border-2 border-accent/30 flex items-center justify-center">
                      <Icon className="h-2.5 w-2.5 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-charcoal-black/80 truncate">{event.label}</p>
                      <p className="text-[10px] text-charcoal-black/35 mt-0.5 flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {formatRelativeTime(event.timestamp)}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── Bottom Row: Weekly Reflection + Next Step ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Weekly Reflection */}
        <section>
          <SectionHeader title="This Week in Your Walk" sub="A reflection on your recent engagement" />
          <div className="bg-white rounded-2xl border border-accent/10 p-6 space-y-3">
            {snapshot?.summaryText ? (
              <>
                <p className="text-sm text-charcoal-black/70 leading-relaxed">{snapshot.summaryText}</p>
                {snapshot.insights?.length > 1 && (
                  <p className="text-xs text-charcoal-black/50 italic leading-relaxed">{snapshot.insights[1]}</p>
                )}
              </>
            ) : (
              <p className="text-sm text-charcoal-black/40">Complete your first week to see a reflection here.</p>
            )}
          </div>
        </section>

        {/* Your Next Step */}
        <section>
          <SectionHeader title="Your Next Step" sub="A suggested direction forward" />
          <div className="bg-white rounded-2xl border border-accent/15 p-6 space-y-4">
            {snapshot?.suggestedNextStep ? (
              <>
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                    <ArrowRight className="h-4 w-4 text-accent" />
                  </div>
                  <p className="text-sm text-charcoal-black/80 leading-relaxed pt-1.5">{snapshot.suggestedNextStep}</p>
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    className="luxury-gradient text-charcoal-black text-xs rounded-xl"
                    onClick={() => navigate("/study-engine")}
                  >
                    Open Study Engine
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs rounded-xl border-accent/20"
                    onClick={() => navigate("/sermons")}
                  >
                    Build a Message
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-charcoal-black/40">
                Start engaging this week to receive a personalized next step.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ── Helpers ── */

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-base font-semibold text-charcoal-black">{title}</h2>
      <p className="text-[11px] text-charcoal-black/40">{sub}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="bg-white rounded-2xl border border-accent/10 p-8 text-center">
      <Sprout className="h-6 w-6 text-accent/30 mx-auto mb-2" />
      <p className="text-sm text-charcoal-black/40">{text}</p>
    </div>
  );
}

function formatRelativeTime(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}
