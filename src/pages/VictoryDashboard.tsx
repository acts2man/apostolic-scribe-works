import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Heart, Flame, PenTool, TrendingUp, ChevronRight, Swords } from "lucide-react";
import { useVictoryCheckins, useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import WarriorVisual, { type WarriorState } from "@/components/victory/WarriorVisual";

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
  { label: "Check In", icon: Heart, route: "/victory/checkin", hint: "Share what you're facing" },
  { label: "Find Scripture", icon: BookOpen, route: "/victory/scripture", hint: "Search for a word" },
  { label: "Prayer Builder", icon: Flame, route: "/victory/prayer", hint: "Build a targeted prayer" },
  { label: "Journal", icon: PenTool, route: "/victory/journal", hint: "Process through writing" },
];

export default function VictoryDashboard() {
  const navigate = useNavigate();
  const { checkins } = useVictoryCheckins();
  const { activeBattles, resolvedBattles } = useVictoryBattles();

  const todayVerse = DAILY_VERSES[new Date().getDay() % DAILY_VERSES.length];
  const recentCheckins = checkins.slice(0, 3);
  const recentVictories = checkins.filter((c: any) => c.self_reported_victory).slice(0, 3);

  return (
    <div className="max-w-[1200px] mx-auto space-y-16">

      {/* ─── HERO: SPLIT LAYOUT ─── */}
      <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-8 items-center min-h-[340px] pt-8">
        {/* Left: Text */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-6 z-10"
        >
          <div className="inline-flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground/50">
            Victory Assistant
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground tracking-tight leading-[1.1]">
            Walk in Victory
          </h1>
          <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
            A scripture-first space for overcoming life's battles and growing in strength.
          </p>

          {/* Scripture quote */}
          <div className="border-l-2 border-accent/30 pl-5 py-1">
            <blockquote className="font-display text-base md:text-lg text-foreground/80 italic leading-relaxed">
              "{todayVerse.text}"
            </blockquote>
            <p className="text-xs text-muted-foreground/60 mt-2 font-medium">— {todayVerse.ref}</p>
          </div>
        </motion.div>

        {/* Right: Warrior figure */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.12 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="hidden lg:flex items-end justify-center relative"
        >
          <motion.img
            src={warriorImg}
            alt=""
            width={380}
            height={520}
            className="select-none pointer-events-none mix-blend-luminosity"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          {/* Atmospheric glow behind warrior */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[300px] h-[120px] bg-accent/5 rounded-full blur-3xl" />
        </motion.div>
      </div>

      {/* ─── QUICK ACTIONS ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {quickActions.map((action, i) => (
          <motion.button
            key={action.label}
            onClick={() => navigate(action.route)}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: "easeOut" }}
            className={cn(
              "group relative p-6 rounded-2xl border border-border/30 bg-card/60 text-left",
              "hover:border-accent/25 hover:shadow-[0_8px_30px_-12px_hsl(var(--accent)/0.15)]",
              "hover:-translate-y-1 transition-all duration-300"
            )}
          >
            <div className="h-11 w-11 rounded-2xl bg-muted/40 flex items-center justify-center mb-4 group-hover:bg-accent/10 transition-all duration-300">
              <action.icon className="h-5 w-5 text-muted-foreground group-hover:text-accent transition-colors duration-300" />
            </div>
            <h4 className="font-medium text-foreground text-sm mb-1">{action.label}</h4>
            <p className="text-[11px] text-muted-foreground/50 leading-relaxed">{action.hint}</p>
          </motion.button>
        ))}
      </div>

      {/* ─── CONTENT GRID ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Active Battles */}
        <ContentSection
          title="Current Battles"
          action={{ label: "View All", onClick: () => navigate("/victory/battles") }}
        >
          {activeBattles.length === 0 ? (
            <EmptyState text="No active battles tracked yet." />
          ) : (
            <div className="space-y-2">
              {activeBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="flex items-center justify-between p-4 rounded-xl border border-border/20 bg-card/30 hover:bg-card/60 transition-all duration-200">
                  <div className="flex items-center gap-3">
                    <Swords className="h-4 w-4 text-destructive/50" />
                    <span className="text-sm font-medium text-foreground">{b.category}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="h-1 w-12 bg-muted/50 rounded-full overflow-hidden">
                      <div className="h-full bg-destructive/40 rounded-full" style={{ width: `${b.intensity * 10}%` }} />
                    </div>
                    <span className="text-[10px] text-muted-foreground/50 w-6 text-right">{b.intensity}/10</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ContentSection>

        {/* Recent Check-Ins */}
        <ContentSection
          title="Recent Check-Ins"
          action={{ label: "New", onClick: () => navigate("/victory/checkin") }}
        >
          {recentCheckins.length === 0 ? (
            <EmptyState text="No check-ins yet. Start your first one." />
          ) : (
            <div className="space-y-2">
              {recentCheckins.map((c: any) => (
                <div key={c.id} className="p-4 rounded-xl border border-border/20 bg-card/30 space-y-2 hover:bg-card/60 transition-all duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground/50">{format(new Date(c.created_at), "MMM d, h:mm a")}</span>
                    {c.self_reported_victory && <Badge variant="accent" className="text-[10px]">Victory</Badge>}
                  </div>
                  {c.battle_category && <Badge variant="outline" className="text-[10px]">{c.battle_category}</Badge>}
                  <p className="text-sm text-foreground/60 line-clamp-2 leading-relaxed">{c.freeform_text}</p>
                </div>
              ))}
            </div>
          )}
        </ContentSection>

        {/* Victories */}
        <ContentSection title="Victories" titleIcon={<TrendingUp className="h-4 w-4 text-accent/50" />}>
          {recentVictories.length === 0 ? (
            <EmptyState text="Your breakthroughs will appear here." />
          ) : (
            <div className="space-y-2">
              {recentVictories.map((v: any) => (
                <div key={v.id} className="p-4 rounded-xl border border-border/20 bg-card/30 hover:bg-card/60 transition-all duration-200">
                  <p className="text-[10px] text-muted-foreground/50 mb-1">{format(new Date(v.created_at), "MMM d")}</p>
                  <p className="text-sm text-foreground/60 leading-relaxed">{v.victory_note || v.freeform_text}</p>
                </div>
              ))}
            </div>
          )}
        </ContentSection>

        {/* Battles Won */}
        <ContentSection title="Battles Won">
          {resolvedBattles.length === 0 ? (
            <EmptyState text="Resolved battles will appear here." />
          ) : (
            <div className="space-y-2">
              {resolvedBattles.slice(0, 5).map((b: any) => (
                <div key={b.id} className="p-4 rounded-xl border border-border/20 bg-card/30 flex items-center justify-between hover:bg-card/60 transition-all duration-200">
                  <span className="text-sm text-foreground/60">{b.category}</span>
                  <span className="text-[10px] text-muted-foreground/40">{b.resolved_at ? format(new Date(b.resolved_at), "MMM d") : ""}</span>
                </div>
              ))}
            </div>
          )}
        </ContentSection>
      </div>
    </div>
  );
}

/* ── Helper components ── */
function ContentSection({ title, titleIcon, action, children }: {
  title: string;
  titleIcon?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
          {titleIcon} {title}
        </h2>
        {action && (
          <Button variant="ghost" size="sm" onClick={action.onClick} className="text-xs text-muted-foreground/60 hover:text-foreground">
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
    <div className="p-10 text-center rounded-2xl border border-border/10 bg-muted/5">
      <p className="text-sm text-muted-foreground/40">{text}</p>
    </div>
  );
}
