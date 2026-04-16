import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen, PenLine, FileText, ArrowRight, Mic, Plus, Brain, LogIn, Clock,
  TrendingUp, Zap, ChevronRight, ScrollText, HandHeart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSermons } from "@/hooks/useSermons";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useProfile } from "@/hooks/useProfile";
import { useVoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import { useRetention } from "@/hooks/useRetention";
import { useFormation } from "@/hooks/useFormation";
import SermonStatusBadge from "@/components/sermon-builder/SermonStatusBadge";
import DailyCheckin from "@/components/retention/DailyCheckin";
import GrowthStats from "@/components/retention/GrowthStats";
import ReEngagementPrompt from "@/components/retention/ReEngagementPrompt";
import WeeklyReset from "@/components/retention/WeeklyReset";
import ContextualSuggestions from "@/components/retention/ContextualSuggestions";
import FormationInsightPanel from "@/components/formation/FormationInsightPanel";
import WeeklyFormationSummary from "@/components/formation/WeeklyFormationSummary";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading: sermonsLoading } = useSermons();
  const { entries } = useKnowledgeBase();
  const { profile: userProfile, isLoading: profileLoading } = useProfile();
  const { profile: voiceProfile } = useVoiceProfile();
  const { stats, isLoading: retentionLoading, dailyCheckin, setWeeklyFocus } = useRetention();
  const { snapshot, previousCategories } = useFormation();

  // Unified loading gate — wait for all async data before rendering
  const isDataReady = !sermonsLoading && !profileLoading && !retentionLoading;
  const [showDashboard, setShowDashboard] = useState(false);

  useEffect(() => {
    if (isDataReady) {
      // Small delay to let all state settle, then fade in
      const t = setTimeout(() => setShowDashboard(true), 80);
      return () => clearTimeout(t);
    }
  }, [isDataReady]);

  useEffect(() => {
    if (user && !profileLoading && userProfile && !userProfile.onboarding_completed) {
      navigate("/onboarding");
    }
  }, [user, userProfile, profileLoading, navigate]);

  const confidence = voiceProfile?.overall_confidence ?? 0;
  const confidenceStage = voiceProfile?.confidence_stage ?? "insufficient_evidence";
  const confidenceLabel = getConfidenceLabel(confidenceStage);
  const totalUploads = voiceProfile?.total_uploads_analyzed ?? 0;

  const statCards = [
    { label: "Total Sermons", value: sermons.length, sub: "All time", icon: <ScrollText className="h-4 w-4" />, variant: "dark" as const },
    { label: "Knowledge Base", value: entries.length, sub: "Uploads", icon: <Brain className="h-4 w-4" />, variant: "gold" as const },
    { label: "Voice Confidence", value: `${confidence}%`, sub: confidenceLabel.label, icon: <Mic className="h-4 w-4" />, variant: "dark" as const },
    { label: "Sermons Analyzed", value: totalUploads, sub: "Voice model training", icon: <TrendingUp className="h-4 w-4" />, variant: "gold" as const },
  ];

  if (!showDashboard) {
    return (
      <div className="max-w-[1200px] mx-auto space-y-8">
        {/* Skeleton stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="rounded-[1.75rem] border border-accent/15 p-5 h-[120px] animate-pulse bg-muted/30" />
          ))}
        </div>
        {/* Skeleton retention row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="rounded-2xl border border-accent/15 p-6 h-[140px] animate-pulse bg-muted/30" />
          ))}
        </div>
        {/* Skeleton two-column */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-accent/15 p-6 h-[260px] animate-pulse bg-muted/30" />
          <div className="lg:col-span-3 rounded-2xl border border-accent/15 p-6 h-[260px] animate-pulse bg-muted/30" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-8 animate-in fade-in duration-300">

      {/* ── Re-engagement prompt (shown after inactivity) ── */}
      {user && stats && <ReEngagementPrompt stats={stats} />}

      {/* ── Stat Cards Row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      {/* ── Retention Row: Check-in + Weekly Focus + Growth ── */}
      {user && stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <DailyCheckin
            onCheckin={(mood) => dailyCheckin.mutate(mood)}
            isLoading={dailyCheckin.isPending}
            completed={!!stats.todayCheckin}
            completedMood={stats.todayCheckin?.mood}
          />
          <WeeklyReset
            currentFocus={stats.weeklyFocus}
            onSetFocus={(f) => setWeeklyFocus.mutate(f)}
            isLoading={setWeeklyFocus.isPending}
          />
          <ContextualSuggestions stats={stats} />
        </div>
      )}

      {/* ── Formation Engine ── */}
      {user && snapshot && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormationInsightPanel snapshot={snapshot} previousCategories={previousCategories} />
          <WeeklyFormationSummary snapshot={snapshot} />
        </div>
      )}

      {/* ── Growth Stats ── */}
      {user && stats && (
        <GrowthStats stats={stats} />
      )}

      {/* ── Two Column: Quick Actions + Recent Sermons ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Quick Actions */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-accent/15 p-6 shadow-sm hover:shadow-md transition-shadow duration-300">
          <h2 className="text-base font-semibold text-charcoal-black mb-5 flex items-center gap-2">
            <Zap className="h-4 w-4 text-accent" />
            Quick Actions
          </h2>
          <div className="space-y-1">
            <QuickActionRow icon={<Mic className="h-4 w-4" />} title="New Sermon" sub="Start message builder" onClick={() => navigate("/sermons")} />
            <QuickActionRow icon={<Brain className="h-4 w-4" />} title="Knowledge Base" sub="Upload & train your voice" onClick={() => navigate("/knowledge")} />
            <QuickActionRow icon={<BookOpen className="h-4 w-4" />} title="Bible Reader" sub="Study scripture" onClick={() => navigate("/bible")} />
            <QuickActionRow icon={<HandHeart className="h-4 w-4" />} title="Victory Check-In" sub="Spiritual growth" onClick={() => navigate("/victory/checkin")} />
            <QuickActionRow icon={<FileText className="h-4 w-4" />} title="Notes" sub="Your workspace" onClick={() => navigate("/notes")} />
          </div>
        </div>

        {/* Recent Sermons */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-accent/15 p-6 shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-charcoal-black flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-accent" />
              Recent Sermons
            </h2>
            <Link to="/sermons?view=drafts" className="text-accent text-xs font-medium hover:underline underline-offset-4">
              View All
            </Link>
          </div>

          {sermonsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="rounded-xl border border-accent/10 p-4 space-y-2.5">
                  <div className="h-4 w-3/4 rounded skeleton-shimmer" />
                  <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                </div>
              ))}
            </div>
          ) : sermons.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <PenLine className="h-7 w-7 text-charcoal-black/20 mx-auto" />
              <h3 className="text-sm font-medium text-charcoal-black">No sermons yet</h3>
              <p className="text-charcoal-black/40 text-xs max-w-xs mx-auto">
                Start building your first message.
              </p>
              <Link to="/sermons">
                <Button className="gap-2 mt-2 luxury-gradient text-charcoal-black hover:shadow-[0_0_20px_rgba(199,167,74,0.4)]" size="sm">
                  <Plus className="h-3.5 w-3.5" /> Create Sermon
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-1.5">
              {sermons.slice(0, 6).map(s => (
                <Link
                  key={s.id}
                  to="/sermons?view=drafts"
                  className="flex items-center justify-between p-3.5 rounded-xl hover:bg-accent/5 transition-all duration-200 group"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-charcoal-black truncate group-hover:text-accent transition-colors duration-200">
                      {s.title}
                    </p>
                    <p className="text-[11px] text-charcoal-black/40 mt-0.5 flex items-center gap-1.5">
                      {s.scripture || "No scripture"} · <Clock className="h-3 w-3" /> {new Date(s.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <SermonStatusBadge status={s.status} />
                    <ChevronRight className="h-3.5 w-3.5 text-charcoal-black/20 group-hover:text-accent transition-colors duration-200" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sign in prompt for unauthenticated */}
      {!user && (
        <div className="bg-charcoal-black rounded-2xl border border-accent/20 p-8 text-center space-y-3 gold-border-glow">
          <h3 className="text-base font-medium text-warm-white">Sign in to access all features</h3>
          <p className="text-sm text-warm-white/50">Save sermons, build your voice model, and track your growth.</p>
          <Link to="/auth">
            <Button className="gap-2 luxury-gradient text-charcoal-black hover:shadow-[0_0_30px_rgba(199,167,74,0.5)]">
              <LogIn className="h-4 w-4" /> Sign In
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}

/* ── Stat Card ── */
function StatCard({ label, value, sub, icon, variant }: {
  label: string;
  value: string | number;
  sub: string;
  icon: React.ReactNode;
  variant: "dark" | "gold";
}) {
  const isDark = variant === "dark";
  return (
    <div className={cn(
      "relative flex items-start justify-between overflow-hidden rounded-[1.75rem] border p-5 transition-all duration-300 will-change-transform hover:-translate-y-1.5",
      isDark
        ? "bg-charcoal-black border-accent/28 text-warm-white"
        : "luxury-gradient border-charcoal-black/85 text-charcoal-black"
    )}
    style={{
      boxShadow: isDark
        ? "0 22px 52px -30px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--warm-white) / 0.04)"
        : "0 22px 52px -30px hsl(var(--charcoal-black) / 0.35), inset 0 1px 0 hsl(var(--warm-white) / 0.35)",
    }}>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? "linear-gradient(180deg, transparent 0%, hsl(var(--gold) / 0.06) 100%)"
            : "linear-gradient(180deg, hsl(var(--warm-white) / 0.18) 0%, transparent 100%)",
        }}
      />
      <div className="relative">
        <p className={cn("mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em]", isDark ? "text-accent/70" : "text-charcoal-black/65")}>{label}</p>
        <p className="text-2xl font-bold tracking-tight">{value}</p>
        <p className={cn("mt-1 text-[11px]", isDark ? "text-warm-white/38" : "text-charcoal-black/45")}>{sub}</p>
      </div>
      <div className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-xl border",
        isDark ? "border-accent/15 bg-accent/10 text-accent" : "border-charcoal-black/12 bg-charcoal-black/10 text-charcoal-black"
      )}>
        {icon}
      </div>
    </div>
  );
}

/* ── Quick Action Row ── */
function QuickActionRow({ icon, title, sub, onClick }: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-accent/5 transition-all duration-200 text-left group"
    >
      <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/20 group-hover:scale-105 transition-all duration-200">
        <span className="text-accent/70 group-hover:text-accent transition-colors duration-200">{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-charcoal-black">{title}</p>
        <p className="text-[11px] text-charcoal-black/40">{sub}</p>
      </div>
      <ArrowRight className="h-3.5 w-3.5 text-charcoal-black/20 group-hover:text-accent group-hover:translate-x-0.5 transition-all duration-200 shrink-0" />
    </button>
  );
}
