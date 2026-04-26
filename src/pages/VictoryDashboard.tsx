import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen,
  HandHeart,
  Flame,
  ChevronRight,
  GitFork,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { useVictoryCheckins, useVictoryBattles } from "@/hooks/useVictoryAssistant";
import { useVictoryProfile, useVictoryTeachings } from "@/hooks/useVictoryProfile";
import { format, differenceInDays, formatDistanceToNowStrict } from "date-fns";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import type { WarriorState } from "@/components/victory/WarriorVisual";
import VictoryHero from "@/components/victory/VictoryHero";
import CompanionChat from "@/components/victory/CompanionChat";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const WELCOME_DISMISS_KEY = "victory.welcome.dismissed";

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
  const qc = useQueryClient();
  const { checkins } = useVictoryCheckins();
  const { activeBattles, resolvedBattles } = useVictoryBattles();
  const { depth } = useVictoryProfile();
  const { teachings } = useVictoryTeachings();
  const [teachingLoading, setTeachingLoading] = useState(false);
  const [recentExpanded, setRecentExpanded] = useState(false);

  const todayVerse = DAILY_VERSES[new Date().getDay() % DAILY_VERSES.length];
  const recentVictories = checkins.filter((c: any) => c.self_reported_victory).slice(0, 3);
  const warriorState: WarriorState = recentVictories.length > 0 ? "victory" : activeBattles.length > 0 ? "engaged" : "idle";

  const lastCheckin = checkins[0];
  const daysSince = lastCheckin ? differenceInDays(new Date(), new Date(lastCheckin.created_at)) : null;
  const activeBattle = activeBattles[0];
  const recentTeaching = teachings[0];

  async function handleTeachMe() {
    setTeachingLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("victory-teach", {
        body: { trigger_phrase: "Teach me something I need today" },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("New teaching received");
      qc.invalidateQueries({ queryKey: ["victory-teachings"] });
    } catch (e: any) {
      toast.error(e.message || "Could not generate teaching");
    } finally {
      setTeachingLoading(false);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-10">
      {/* ─── HERO (kept exactly as before) ─── */}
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

      {/* ─── ROW 1 — Companion knows you ─── */}
      <Card className="p-6 md:p-7 border-accent/20 bg-gradient-to-br from-white to-accent/5">
        <div className="flex items-start gap-5 flex-col md:flex-row md:items-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0 w-full">
            <p className="text-sm text-charcoal-black mb-2">
              Your companion knows you{" "}
              <span className="font-bold text-accent">{depth}%</span> — keep sharing to deepen
              your guidance.
            </p>
            <Progress value={depth} className="h-2" />
          </div>
          <Button
            onClick={() => navigate("/victory/foundation")}
            className="bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 shrink-0"
          >
            Deepen My Profile
          </Button>
        </div>
      </Card>

      {/* ─── ROW 2 — Today's Focus ─── */}
      <div>
        <h2 className="text-[11px] uppercase tracking-[0.2em] font-medium text-muted-foreground mb-4">
          Today's Focus
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Active Battle */}
          <FocusCard
            icon={<GitFork className="h-5 w-5" />}
            label="Active Battle"
            tone="dark"
          >
            {activeBattle ? (
              <>
                <p className="text-base font-semibold text-warm-white mb-1.5">
                  {activeBattle.battle_name || activeBattle.category}
                </p>
                {activeBattle.intensity != null && (
                  <p className="text-[11px] text-warm-white/55 mb-4">
                    Intensity {activeBattle.intensity}/10
                  </p>
                )}
                <Button
                  size="sm"
                  onClick={() => navigate("/victory/battles")}
                  className="bg-accent text-charcoal-black hover:bg-accent/90 w-full"
                >
                  Continue Fighting
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm text-warm-white/60 mb-4">No active battle tracked.</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate("/victory/battles")}
                  className="border-accent/30 text-warm-white hover:bg-accent/10 w-full"
                >
                  Track a Battle
                </Button>
              </>
            )}
          </FocusCard>

          {/* Recent Check-In */}
          <FocusCard icon={<HandHeart className="h-5 w-5" />} label="Recent Check-In" tone="light">
            <p className="text-base font-semibold text-charcoal-black mb-1.5">
              {daysSince === null
                ? "No check-ins yet"
                : daysSince === 0
                ? "Checked in today"
                : daysSince === 1
                ? "1 day since check-in"
                : `${daysSince} days since check-in`}
            </p>
            {lastCheckin && (
              <p className="text-[11px] text-muted-foreground mb-4">
                Last: {format(new Date(lastCheckin.created_at), "MMM d, h:mm a")}
              </p>
            )}
            <Button
              size="sm"
              onClick={() => navigate("/victory/walk")}
              className="bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 w-full"
            >
              Check In Today
            </Button>
          </FocusCard>

          {/* Teach Me Something — gold card */}
          <FocusCard icon={<Flame className="h-5 w-5" />} label="Teach Me" tone="gold">
            <p className="text-base font-semibold text-charcoal-black mb-1.5">
              Ready to learn?
            </p>
            <p className="text-[11px] text-charcoal-black/60 mb-4">
              Personalized scripture & doctrine for your walk.
            </p>
            <Button
              size="sm"
              onClick={handleTeachMe}
              disabled={teachingLoading}
              className="bg-charcoal-black text-warm-white hover:bg-charcoal-black/90 w-full"
            >
              {teachingLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Preparing…
                </>
              ) : (
                "Teach Me Something"
              )}
            </Button>
          </FocusCard>
        </div>
      </div>

      {/* ─── Companion Chat ─── */}
      <div>
        <h2 className="text-[11px] uppercase tracking-[0.2em] font-medium text-muted-foreground mb-4">
          Your Companion
        </h2>
        <CompanionChat />
      </div>

      {/* ─── ROW 3 — Recent Teaching ─── */}
      {recentTeaching && (
        <div>
          <h2 className="text-[11px] uppercase tracking-[0.2em] font-medium text-muted-foreground mb-4">
            Recent Teaching
          </h2>
          <Card className="p-6 border-accent/20">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span className="text-[11px] text-muted-foreground">
                {format(new Date(recentTeaching.created_at), "MMM d, yyyy")}
              </span>
              {recentTeaching.teaching_area && (
                <Badge variant="outline" className="text-[10px]">
                  {recentTeaching.teaching_area}
                </Badge>
              )}
            </div>
            {Array.isArray(recentTeaching.scriptures) && recentTeaching.scriptures.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {recentTeaching.scriptures.slice(0, 5).map((s: any, i: number) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 text-xs text-accent font-medium bg-accent/10 px-2.5 py-1 rounded-md"
                  >
                    <BookOpen className="h-3 w-3" />
                    {s.reference || s.ref || "Scripture"}
                  </span>
                ))}
              </div>
            )}
            {!recentExpanded ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRecentExpanded(true)}
                className="text-accent hover:text-accent/80 -ml-2"
              >
                Read Full Teaching <ChevronRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            ) : (
              <div className="space-y-4 pt-2">
                {Array.isArray(recentTeaching.scriptures) &&
                  recentTeaching.scriptures.map((s: any, i: number) => (
                    <div key={i} className="border-l-2 border-accent/40 pl-4 py-1">
                      <p className="font-display italic text-sm text-charcoal-black/85 leading-relaxed">
                        "{s.text || s.verse || ""}"
                      </p>
                      <p className="text-[11px] mt-1 text-accent font-medium">
                        — {s.reference || s.ref}
                      </p>
                    </div>
                  ))}
                {recentTeaching.doctrine_notes && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-accent font-semibold mb-1.5">
                      Doctrine
                    </p>
                    <p className="text-sm text-charcoal-black/75 leading-relaxed whitespace-pre-wrap">
                      {recentTeaching.doctrine_notes}
                    </p>
                  </div>
                )}
                {recentTeaching.application && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-accent font-semibold mb-1.5">
                      Application
                    </p>
                    <p className="text-sm text-charcoal-black/75 leading-relaxed whitespace-pre-wrap">
                      {recentTeaching.application}
                    </p>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ─── Existing stats row (kept) ─── */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Victories" value={recentVictories.length} />
        <StatCard label="Active Battles" value={activeBattles.length} />
        <StatCard label="Battles Won" value={resolvedBattles.length} />
      </div>
    </div>
  );
}

/* ───── Helpers ───── */

function FocusCard({
  icon,
  label,
  tone,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  tone: "dark" | "light" | "gold";
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "rounded-2xl border p-6 flex flex-col h-full",
        tone === "dark" && "bg-charcoal-black border-accent/25 text-warm-white",
        tone === "light" && "bg-white border-accent/15 text-charcoal-black",
        tone === "gold" && "luxury-gradient border-charcoal-black/15 text-charcoal-black",
      )}
    >
      <div className="flex items-center gap-2 mb-4">
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-lg",
            tone === "dark" && "bg-accent/15 text-accent",
            tone === "light" && "bg-accent/10 text-accent",
            tone === "gold" && "bg-charcoal-black/10 text-charcoal-black",
          )}
        >
          {icon}
        </div>
        <span
          className={cn(
            "text-[10px] uppercase tracking-[0.2em] font-medium",
            tone === "dark" && "text-warm-white/45",
            tone === "light" && "text-muted-foreground",
            tone === "gold" && "text-charcoal-black/55",
          )}
        >
          {label}
        </span>
      </div>
      <div className="flex-1 flex flex-col justify-end">{children}</div>
    </motion.div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-5 border-accent/15 text-center">
      <p className="font-display text-3xl font-bold text-charcoal-black">{value}</p>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground mt-1">{label}</p>
    </Card>
  );
}
