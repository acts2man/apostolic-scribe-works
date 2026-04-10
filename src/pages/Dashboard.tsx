import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen, PenTool, FileText, ArrowRight, Mic, Plus, Brain, LogIn, Clock,
  BarChart3, TrendingUp, Upload, Sparkles, AlertTriangle, Check, ChevronRight, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSermons } from "@/hooks/useSermons";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useProfile } from "@/hooks/useProfile";
import { useVoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import ContinueMessage from "@/components/sermon-builder/ContinueMessage";
import SermonStatusBadge from "@/components/sermon-builder/SermonStatusBadge";
import ImprovementDashboard from "@/components/sermon-builder/ImprovementDashboard";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading: sermonsLoading } = useSermons();
  const { entries, isLoading: kbLoading } = useKnowledgeBase();
  const { profile: userProfile, isLoading: profileLoading } = useProfile();
  const { profile: voiceProfile, isLoading: vpLoading } = useVoiceProfile();

  useEffect(() => {
    if (user && !profileLoading && userProfile && !userProfile.onboarding_completed) {
      navigate("/onboarding");
    }
  }, [user, userProfile, profileLoading, navigate]);

  const displayName = userProfile?.display_name || user?.user_metadata?.display_name || "Minister";
  const lastDraft = sermons.find(s => s.status !== "ready" && s.status !== "archived");
  const confidence = voiceProfile?.overall_confidence ?? 0;
  const confidenceStage = voiceProfile?.confidence_stage ?? "insufficient_evidence";
  const confidenceLabel = getConfidenceLabel(confidenceStage);
  const cc = (voiceProfile?.category_confidence || {}) as Record<string, string>;

  const verifiedTraits: string[] = [];
  const emergingTraits: string[] = [];
  const uncertainAreas: string[] = [];

  for (const [key, stage] of Object.entries(cc)) {
    if (key === "overall") continue;
    const label = key.replace(/_/g, " ");
    if (stage === "strong" || stage === "deeply_verified") verifiedTraits.push(label);
    else if (stage === "moderate" || stage === "emerging") emergingTraits.push(label);
    else uncertainAreas.push(label);
  }

  const topBurdens = voiceProfile?.theme_map?.primary_burdens?.filter((b: any) => b.centrality === "primary")?.slice(0, 5) || [];
  const verifiedPhrases = voiceProfile?.phrasebook?.verified_signatures?.slice(0, 6) || [];
  const uploadGuidance = voiceProfile?.upload_guidance || [];

  return (
    <div className="max-w-[1400px] mx-auto space-y-10">
      {/* Welcome */}
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-foreground tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            Your preaching lab — study, build, refine, improve.
          </p>
        </div>
        {!user && (
          <Link to="/auth">
            <Button variant="accent" className="gap-2 shadow-md shadow-accent/15">
              <LogIn className="h-4 w-4" /> Sign In
            </Button>
          </Link>
        )}
      </div>

      {/* Continue Message */}
      {lastDraft && (
        <div className="animate-fade-in stagger-1">
          <ContinueMessage sermon={lastDraft} />
        </div>
      )}

      {/* Voice Model Summary */}
      <div className="rounded-2xl border border-border/30 bg-card/50 p-7 animate-fade-in stagger-2">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5 mb-6">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-muted/50 flex items-center justify-center">
              <Mic className="h-5 w-5 text-accent" />
            </div>
            <div>
              <h2 className="font-display text-lg font-medium text-foreground">Voice Model</h2>
              <p className="text-xs text-muted-foreground/60 mt-0.5">
                {voiceProfile
                  ? `${voiceProfile.total_uploads_analyzed} sermons · ${voiceProfile.total_words_analyzed?.toLocaleString()} words`
                  : `${entries.length} uploads — not yet analyzed`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className={`text-2xl font-display font-medium ${confidenceLabel.color}`}>{confidence}%</p>
              <p className={`text-[10px] ${confidenceLabel.color}/70`}>{confidenceLabel.label}</p>
            </div>
            <Link to="/knowledge">
              <Button size="sm" variant="outline" className="gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" /> Profile
              </Button>
            </Link>
          </div>
        </div>

        {/* Category confidence */}
        {voiceProfile && Object.keys(cc).length > 1 && (
          <div className="grid grid-cols-4 md:grid-cols-8 gap-2 mb-5">
            {Object.entries(cc).filter(([k]) => k !== "overall").map(([key, stage]) => {
              const cl = getConfidenceLabel(stage as string);
              return (
                <div key={key} className="text-center surface-sunken rounded-xl p-2.5">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground/50 truncate">{key.replace(/_/g, " ")}</p>
                  <p className={`text-[10px] font-medium mt-0.5 ${cl.color}`}>
                    {(stage as string) === "insufficient_evidence" ? "Low" : (stage as string) === "early_pattern" ? "Early" : (stage as string) === "emerging" ? "Growing" : (stage as string) === "moderate" ? "Good" : "Strong"}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Three columns */}
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { title: "Verified", icon: Check, color: "text-accent", items: verifiedTraits, empty: "No verified categories yet" },
            { title: "Emerging", icon: Sparkles, color: "text-accent/70", items: emergingTraits, empty: "Building patterns…" },
            { title: "Still Needs", icon: AlertTriangle, color: "text-muted-foreground", items: uncertainAreas, empty: "All areas have data" },
          ].map(col => (
            <div key={col.title} className="surface-sunken rounded-xl p-4">
              <h3 className={`text-[10px] font-medium uppercase tracking-wider ${col.color} mb-2.5 flex items-center gap-1.5`}>
                <col.icon className="h-3 w-3" /> {col.title}
              </h3>
              {col.items.length > 0 ? (
                <ul className="space-y-1">
                  {col.items.map(t => (
                    <li key={t} className="text-xs text-foreground/70 capitalize">• {t}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground/40">{col.empty}</p>
              )}
            </div>
          ))}
        </div>

        {/* Burdens & phrases */}
        {(topBurdens.length > 0 || verifiedPhrases.length > 0) && (
          <div className="mt-5 flex flex-wrap gap-5">
            {topBurdens.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1.5">Top Burdens</p>
                <div className="flex flex-wrap gap-1.5">
                  {topBurdens.map((b: any) => (
                    <span key={b.theme} className="text-xs bg-accent/10 text-accent px-2.5 py-1 rounded-full">{b.theme}</span>
                  ))}
                </div>
              </div>
            )}
            {verifiedPhrases.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground/40 mb-1.5">Verified Phrases</p>
                <div className="flex flex-wrap gap-1.5">
                  {verifiedPhrases.map((p: any) => (
                    <span key={p.phrase} className="text-xs bg-muted/40 text-foreground/60 px-2.5 py-1 rounded-full italic">"{p.phrase}"</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Upload guidance */}
        {uploadGuidance.length > 0 && (
          <div className="mt-5 surface-sunken rounded-xl p-4">
            <p className="text-[10px] font-medium text-accent/70 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Upload className="h-3 w-3" /> Recommended Uploads
            </p>
            <div className="flex flex-wrap gap-2">
              {uploadGuidance.slice(0, 3).map((g: string, i: number) => (
                <span key={i} className="text-xs text-muted-foreground/60">• {g}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Hero CTA */}
      <Link
        to="/sermons"
        className="block group relative overflow-hidden rounded-2xl bg-primary text-primary-foreground p-8 transition-all duration-300 hover:shadow-elevated hover:-translate-y-0.5 animate-fade-in stagger-3"
      >
        <div className="flex items-start justify-between relative">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Mic className="h-4 w-4 text-primary-foreground/40" />
              <span className="text-[10px] font-medium uppercase tracking-[0.15em] text-primary-foreground/40">
                Sermon Builder
              </span>
            </div>
            <h2 className="font-display text-2xl font-medium tracking-tight">Start a New Sermon</h2>
            <p className="text-primary-foreground/40 text-sm max-w-lg leading-relaxed">
              From idea to manuscript — guided by your voice model.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-primary-foreground/30 group-hover:text-primary-foreground/60 group-hover:translate-x-1 transition-all duration-300 mt-2 shrink-0" />
        </div>
      </Link>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in stagger-4">
        {[
          { title: "Guided Builder", icon: Mic, to: "/sermons", desc: "Full sermon workflow" },
          { title: "Quick Build", icon: Zap, to: "/sermons?mode=quick", desc: "One-step generation" },
          { title: "Knowledge Base", icon: Brain, to: "/knowledge", desc: "Upload & train" },
          { title: "My Sermons", icon: FileText, to: "/sermons?view=drafts", desc: "Saved drafts" },
        ].map((a, i) => (
          <Link
            key={a.title}
            to={a.to}
            className={cn(
              "group p-6 rounded-2xl border border-border/30 bg-card/50 text-center",
              "hover:border-accent/25 hover:bg-accent/5 hover:-translate-y-1",
              "transition-all duration-300"
            )}
          >
            <div className="h-11 w-11 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-3 group-hover:bg-accent/15 transition-all duration-300">
              <a.icon className="h-5 w-5 text-muted-foreground group-hover:text-accent transition-colors duration-300" />
            </div>
            <span className="font-medium text-foreground text-sm block">{a.title}</span>
            <span className="text-[11px] text-muted-foreground/50">{a.desc}</span>
          </Link>
        ))}
      </div>

      {/* Recent Sermons + Improvement */}
      <div className="grid lg:grid-cols-3 gap-8 animate-fade-in stagger-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-medium text-foreground tracking-tight">Recent Sermons</h2>
            <Link to="/sermons?view=drafts" className="text-accent text-xs font-medium hover:underline underline-offset-4">View all</Link>
          </div>
          {sermonsLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="rounded-xl border border-border/20 p-4 space-y-2.5"><div className="h-4 w-3/4 rounded skeleton-shimmer" /><div className="h-3 w-1/2 rounded skeleton-shimmer" /></div>)}</div>
          ) : sermons.length === 0 ? (
            <div className="surface-sunken p-10 text-center rounded-2xl space-y-3">
              <PenTool className="h-7 w-7 text-muted-foreground/30 mx-auto" />
              <h3 className="font-display text-base font-medium text-foreground">No sermons yet</h3>
              <p className="text-muted-foreground/50 text-sm max-w-sm mx-auto">Start building your first message.</p>
              <Link to="/sermons"><Button variant="accent" className="gap-2"><Plus className="h-4 w-4" /> Create First Sermon</Button></Link>
            </div>
          ) : (
            <div className="space-y-2">
              {sermons.slice(0, 5).map(s => (
                <Link key={s.id} to="/sermons?view=drafts" className="flex items-center justify-between p-4 rounded-xl border border-border/20 bg-card/30 hover:bg-card hover:border-border/40 transition-all duration-200">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-medium text-foreground truncate">{s.title}</p>
                    <p className="text-[11px] text-muted-foreground/50 mt-0.5 flex items-center gap-2">
                      {s.scripture || "No scripture"} · <Clock className="h-3 w-3" /> {new Date(s.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <SermonStatusBadge status={s.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <h2 className="font-display text-lg font-medium text-foreground tracking-tight">Improvement</h2>
          <ImprovementDashboard />
        </div>
      </div>
    </div>
  );
}
