import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen, PenTool, FileText, ArrowRight, Mic, Plus, Brain, LogIn, Clock,
  TrendingUp, Zap, ChevronRight, ScrollText, Heart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSermons } from "@/hooks/useSermons";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useProfile } from "@/hooks/useProfile";
import { useVoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import SermonStatusBadge from "@/components/sermon-builder/SermonStatusBadge";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading: sermonsLoading } = useSermons();
  const { entries } = useKnowledgeBase();
  const { profile: userProfile, isLoading: profileLoading } = useProfile();
  const { profile: voiceProfile } = useVoiceProfile();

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

  return (
    <div className="max-w-[1200px] mx-auto space-y-8">

      {/* ── Stat Cards Row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      {/* ── Two Column: Quick Actions + Recent Sermons ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Quick Actions */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900 mb-5 flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#C9A241]" />
            Quick Actions
          </h2>
          <div className="space-y-1">
            <QuickActionRow
              icon={<Mic className="h-4 w-4" />}
              title="New Sermon"
              sub="Start guided builder"
              onClick={() => navigate("/sermons")}
            />
            <QuickActionRow
              icon={<Zap className="h-4 w-4" />}
              title="Quick Build"
              sub="One-step generation"
              onClick={() => navigate("/sermons?mode=quick")}
            />
            <QuickActionRow
              icon={<Brain className="h-4 w-4" />}
              title="Knowledge Base"
              sub="Upload & train your voice"
              onClick={() => navigate("/knowledge")}
            />
            <QuickActionRow
              icon={<BookOpen className="h-4 w-4" />}
              title="Bible Reader"
              sub="Study scripture"
              onClick={() => navigate("/bible")}
            />
            <QuickActionRow
              icon={<Heart className="h-4 w-4" />}
              title="Victory Check-In"
              sub="Spiritual growth"
              onClick={() => navigate("/victory/checkin")}
            />
            <QuickActionRow
              icon={<FileText className="h-4 w-4" />}
              title="Notes"
              sub="Your workspace"
              onClick={() => navigate("/notes")}
            />
          </div>
        </div>

        {/* Recent Sermons */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-[#C9A241]" />
              Recent Sermons
            </h2>
            <Link to="/sermons?view=drafts" className="text-[#C9A241] text-xs font-medium hover:underline underline-offset-4">
              View All
            </Link>
          </div>

          {sermonsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="rounded-xl border border-gray-100 p-4 space-y-2.5">
                  <div className="h-4 w-3/4 rounded bg-gray-100 animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-gray-100 animate-pulse" />
                </div>
              ))}
            </div>
          ) : sermons.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <PenTool className="h-7 w-7 text-gray-300 mx-auto" />
              <h3 className="text-sm font-medium text-gray-900">No sermons yet</h3>
              <p className="text-gray-400 text-xs max-w-xs mx-auto">
                Start building your first message.
              </p>
              <Link to="/sermons">
                <Button className="gap-2 mt-2 bg-[#C9A241] text-white hover:bg-[#C9A241]/90" size="sm">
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
                  className="flex items-center justify-between p-3.5 rounded-xl hover:bg-gray-50 transition-all duration-200 group"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate group-hover:text-[#C9A241] transition-colors duration-200">
                      {s.title}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1.5">
                      {s.scripture || "No scripture"} · <Clock className="h-3 w-3" /> {new Date(s.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <SermonStatusBadge status={s.status} />
                    <ChevronRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-[#C9A241] transition-colors duration-200" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sign in prompt for unauthenticated */}
      {!user && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3 shadow-sm">
          <h3 className="text-base font-medium text-gray-900">Sign in to access all features</h3>
          <p className="text-sm text-gray-500">Save sermons, build your voice model, and track your growth.</p>
          <Link to="/auth">
            <Button className="gap-2 bg-[#C9A241] text-white hover:bg-[#C9A241]/90">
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
      "rounded-2xl p-5 flex items-start justify-between shadow-sm hover:shadow-md transition-shadow duration-200 border",
      isDark
        ? "bg-[#1a1a1a] border-[#2a2a2a] text-white"
        : "bg-[#C9A241] border-[#b8922e] text-white"
    )}>
      <div>
        <p className={cn("text-[11px] font-medium mb-1.5", isDark ? "text-white/50" : "text-white/70")}>{label}</p>
        <p className="text-2xl font-bold tracking-tight">{value}</p>
        <p className={cn("text-[11px] mt-1", isDark ? "text-white/30" : "text-white/50")}>{sub}</p>
      </div>
      <div className={cn(
        "h-10 w-10 rounded-xl flex items-center justify-center",
        isDark ? "bg-white/10 text-[#C9A241]" : "bg-white/20 text-white"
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
      className="w-full flex items-center gap-3.5 p-3.5 rounded-xl hover:bg-gray-50 transition-all duration-200 text-left group"
    >
      <div className="h-9 w-9 rounded-xl bg-gray-100 flex items-center justify-center shrink-0 group-hover:bg-[#C9A241]/15 transition-all duration-200">
        <span className="text-gray-500 group-hover:text-[#C9A241] transition-colors duration-200">{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{title}</p>
        <p className="text-[11px] text-gray-400">{sub}</p>
      </div>
      <ArrowRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-[#C9A241] group-hover:translate-x-0.5 transition-all duration-200 shrink-0" />
    </button>
  );
}
