import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, HandHeart, ChevronsUp, PenLine, TrendingUp, ChevronRight, GitFork } from "lucide-react";
import { useVictoryCheckins, useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import type { WarriorState } from "@/components/victory/WarriorVisual";
import VictoryHero from "@/components/victory/VictoryHero";

const DAILY_VERSES = [
  { ref: "Romans 8:37", text: "Nay, in all these things we are more than conquerors through him that loved us." },
  { ref: "1 John 5:4", text: "For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith." },
  { ref: "2 Corinthians 2:14", text: "Now thanks be unto God, which always causeth us to triumph in Christ." },
  { ref: "Philippians 4:13", text: "I can do all things through Christ which strengtheneth me." },
  { ref: "Isaiah 41:10", text: "Fear thou not; for I am with thee: be not dismayed; for I am thy God." },
  { ref: "Psalm 34:17", text: "The righteous cry, and the LORD heareth, and delivereth them out of all their troubles." },
  { ref: "James 4:7", text: "Submit yourselves therefore to God. Resist the devil, and he will flee from you." },
];

const quickActions = [
  { label: "Check In", icon: HandHeart, route: "/victory/checkin", hint: "Share what you're facing" },
  { label: "Find Scripture", icon: BookOpen, route: "/victory/scripture", hint: "Search for a word" },
  { label: "Prayer Builder", icon: ChevronsUp, route: "/victory/prayer", hint: "Build a targeted prayer" },
  { label: "Journal", icon: PenLine, route: "/victory/journal", hint: "Process through writing" },
];

export default function VictoryDashboard() {
  const navigate = useNavigate();
  const { checkins } = useVictoryCheckins();
  const { activeBattles, resolvedBattles } = useVictoryBattles();

  const todayVerse = DAILY_VERSES[new Date().getDay() % DAILY_VERSES.length];
  const recentCheckins = checkins.slice(0, 3);
  const recentVictories = checkins.filter((c: any) => c.self_reported_victory).slice(0, 3);
  const warriorState: WarriorState = recentVictories.length > 0 ? "victory" : activeBattles.length > 0 ? "engaged" : "idle";

  return (
    <div className="max-w-[1200px] mx-auto space-y-10">

      {/* ─── HERO ─── */}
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

      {/* ─── QUICK ACTIONS — premium cards ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((action, i) => {
          const isGold = i % 2 !== 0;
          return (
            <motion.button
              key={action.label}
              onClick={() => navigate(action.route)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: "easeOut" }}
              className={cn(
                "group relative flex flex-col items-start overflow-hidden rounded-[1.75rem] border p-6 transition-all duration-300 will-change-transform hover:-translate-y-1.5 text-left",
                isGold
                  ? "luxury-gradient border-charcoal-black/85 text-charcoal-black"
                  : "bg-charcoal-black border-accent/28 text-warm-white"
              )}
              style={{
                boxShadow: isGold
                  ? "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)"
                  : "0 22px 52px -30px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--warm-white) / 0.04)",
              }}
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: isGold
                    ? "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)"
                    : "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)",
                }}
              />
              <div className={cn(
                "relative flex h-11 w-11 items-center justify-center rounded-xl border mb-4 transition-all duration-300",
                isGold
                  ? "border-charcoal-black/12 bg-charcoal-black/10 text-charcoal-black group-hover:bg-charcoal-black/15"
                  : "border-accent/15 bg-accent/10 text-accent group-hover:bg-accent/15"
              )}>
                <action.icon className="h-5 w-5" />
              </div>
              <h4 className={cn(
                "relative font-semibold text-sm mb-1 tracking-tight",
                isGold ? "text-charcoal-black" : "text-warm-white"
              )}>{action.label}</h4>
              <p className={cn(
                "relative text-[11px] leading-relaxed",
                isGold ? "text-charcoal-black/50" : "text-warm-white/38"
              )}>{action.hint}</p>
            </motion.button>
          );
        })}
      </div>

      {/* ─── CONTENT GRID ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ContentSection
          title="Current Battles"
          action={{ label: "View All", onClick: () => navigate("/victory/battles") }}
        >
          {activeBattles.length === 0 ? (
            <EmptyState text="No active battles tracked yet." />
          ) : (
            <div className="space-y-2">
              {activeBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="flex items-center justify-between p-4 rounded-xl border border-accent/10 bg-white hover:shadow-sm transition-all duration-200">
                  <div className="flex items-center gap-3">
                    <GitFork className="h-4 w-4 text-destructive/60" />
                    <span className="text-sm font-medium text-charcoal-black">{b.category}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="h-1.5 w-14 bg-muted/50 rounded-full overflow-hidden">
                      <div className="h-full bg-destructive/50 rounded-full" style={{ width: `${b.intensity * 10}%` }} />
                    </div>
                    <span className="text-[10px] text-muted-foreground w-6 text-right">{b.intensity}/10</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ContentSection>

        <ContentSection
          title="Recent Check-Ins"
          action={{ label: "New", onClick: () => navigate("/victory/checkin") }}
        >
          {recentCheckins.length === 0 ? (
            <EmptyState text="No check-ins yet. Start your first one." />
          ) : (
            <div className="space-y-2">
              {recentCheckins.map((c: any) => (
                <div key={c.id} className="p-4 rounded-xl border border-accent/10 bg-white space-y-2 hover:shadow-sm transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground">{format(new Date(c.created_at), "MMM d, h:mm a")}</span>
                    {c.self_reported_victory && <Badge variant="accent" className="text-[10px]">Victory</Badge>}
                  </div>
                  {c.battle_category && <Badge variant="outline" className="text-[10px]">{c.battle_category}</Badge>}
                  <p className="text-sm text-charcoal-black/60 line-clamp-2 leading-relaxed">{c.freeform_text}</p>
                </div>
              ))}
            </div>
          )}
        </ContentSection>

        <ContentSection title="Victories" titleIcon={<TrendingUp className="h-4 w-4 text-accent" />}>
          {recentVictories.length === 0 ? (
            <EmptyState text="Your breakthroughs will appear here." />
          ) : (
            <div className="space-y-2">
              {recentVictories.map((v: any) => (
                <div key={v.id} className="p-4 rounded-xl border border-accent/10 bg-white hover:shadow-sm transition-all duration-200">
                  <p className="text-[10px] text-muted-foreground mb-1">{format(new Date(v.created_at), "MMM d")}</p>
                  <p className="text-sm text-charcoal-black/60 leading-relaxed">{v.victory_note || v.freeform_text}</p>
                </div>
              ))}
            </div>
          )}
        </ContentSection>

        <ContentSection title="Battles Won">
          {resolvedBattles.length === 0 ? (
            <EmptyState text="Resolved battles will appear here." />
          ) : (
            <div className="space-y-2">
              {resolvedBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="p-4 rounded-xl border border-accent/10 bg-white flex items-center justify-between hover:shadow-sm transition-all duration-200">
                  <span className="text-sm text-charcoal-black/70">{b.category}</span>
                  <span className="text-[10px] text-muted-foreground">{b.resolved_at ? format(new Date(b.resolved_at), "MMM d") : ""}</span>
                </div>
              ))}
            </div>
          )}
        </ContentSection>
      </div>
    </div>
  );
}

function ContentSection({ title, titleIcon, action, children }: {
  title: string;
  titleIcon?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-accent/15 p-6 shadow-sm hover:shadow-md transition-shadow duration-300">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-charcoal-black flex items-center gap-2">
          {titleIcon} {title}
        </h2>
        {action && (
          <Button variant="ghost" size="sm" onClick={action.onClick} className="text-xs text-accent hover:text-accent/80">
            {action.label} <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        )}
      </div>
      {children}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="p-10 text-center rounded-xl border border-accent/10 bg-muted/5">
      <p className="text-sm text-muted-foreground/50">{text}</p>
    </div>
  );
}
