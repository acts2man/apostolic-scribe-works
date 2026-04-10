import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen, PenTool, FileText, ArrowRight, Mic, Plus, Brain, LogIn, Clock,
  BarChart3, TrendingUp, Shield, Upload, Sparkles, AlertTriangle, Check, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { useSermons } from "@/hooks/useSermons";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useProfile } from "@/hooks/useProfile";
import { useVoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import ContinueMessage from "@/components/sermon-builder/ContinueMessage";
import SermonStatusBadge from "@/components/sermon-builder/SermonStatusBadge";
import ImprovementDashboard from "@/components/sermon-builder/ImprovementDashboard";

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

  // Build "what it knows" vs "what it needs"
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
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Welcome */}
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground tracking-tight">
            Welcome back, {displayName}
          </h1>
          <p className="text-muted-foreground mt-1 text-base leading-relaxed">
            Your preaching lab — study, build, refine, improve.
          </p>
        </div>
        {!user && (
          <Link to="/auth">
            <Button className="bg-accent text-accent-foreground gap-2 shadow-md shadow-accent/20">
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

      {/* Voice Model Summary — The "Home Base" */}
      <div className="glass-card p-6 border-l-4 border-l-accent animate-fade-in stagger-2">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center">
              <Mic className="h-6 w-6 text-accent" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-foreground">Voice Model</h2>
              <p className="text-sm text-muted-foreground">
                {voiceProfile
                  ? `${voiceProfile.total_uploads_analyzed} sermons · ${voiceProfile.total_words_analyzed?.toLocaleString()} words`
                  : `${entries.length} uploads — not yet analyzed`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className={`text-3xl font-bold ${confidenceLabel.color}`}>{confidence}%</p>
              <p className={`text-xs ${confidenceLabel.color}`}>{confidenceLabel.label}</p>
            </div>
            <Link to="/knowledge">
              <Button size="sm" variant="outline" className="gap-1.5">
                <BarChart3 className="h-3.5 w-3.5" /> View Profile
              </Button>
            </Link>
          </div>
        </div>

        {/* Category confidence mini-grid */}
        {voiceProfile && Object.keys(cc).length > 1 && (
          <div className="grid grid-cols-4 md:grid-cols-8 gap-2 mb-4">
            {Object.entries(cc).filter(([k]) => k !== "overall").map(([key, stage]) => {
              const cl = getConfidenceLabel(stage as string);
              return (
                <div key={key} className="text-center bg-muted/20 rounded-lg p-2">
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground truncate">{key.replace(/_/g, " ")}</p>
                  <p className={`text-[10px] font-semibold mt-0.5 ${cl.color}`}>
                    {(stage as string) === "insufficient_evidence" ? "Low" : (stage as string) === "early_pattern" ? "Early" : (stage as string) === "emerging" ? "Growing" : (stage as string) === "moderate" ? "Good" : "Strong"}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Three columns: Verified / Emerging / Needs */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-muted/20 rounded-lg p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-green-500 mb-2 flex items-center gap-1.5">
              <Check className="h-3 w-3" /> Verified
            </h3>
            {verifiedTraits.length > 0 ? (
              <ul className="space-y-1">
                {verifiedTraits.map(t => (
                  <li key={t} className="text-xs text-foreground capitalize">• {t}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No verified categories yet</p>
            )}
          </div>
          <div className="bg-muted/20 rounded-lg p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-2 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" /> Emerging
            </h3>
            {emergingTraits.length > 0 ? (
              <ul className="space-y-1">
                {emergingTraits.map(t => (
                  <li key={t} className="text-xs text-foreground capitalize">• {t}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">Building patterns…</p>
            )}
          </div>
          <div className="bg-muted/20 rounded-lg p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <AlertTriangle className="h-3 w-3" /> Still Needs
            </h3>
            {uncertainAreas.length > 0 ? (
              <ul className="space-y-1">
                {uncertainAreas.map(t => (
                  <li key={t} className="text-xs text-foreground capitalize">• {t}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">All areas have data</p>
            )}
          </div>
        </div>

        {/* Top burdens + verified phrases */}
        {(topBurdens.length > 0 || verifiedPhrases.length > 0) && (
          <div className="mt-4 flex flex-wrap gap-4">
            {topBurdens.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Top Burdens</p>
                <div className="flex flex-wrap gap-1">
                  {topBurdens.map((b: any) => (
                    <span key={b.theme} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{b.theme}</span>
                  ))}
                </div>
              </div>
            )}
            {verifiedPhrases.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Verified Phrases</p>
                <div className="flex flex-wrap gap-1">
                  {verifiedPhrases.map((p: any) => (
                    <span key={p.phrase} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full italic">"{p.phrase}"</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Upload guidance */}
        {uploadGuidance.length > 0 && (
          <div className="mt-4 bg-amber-500/5 border border-amber-500/15 rounded-lg p-3">
            <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Upload className="h-3 w-3" /> Recommended Uploads
            </p>
            <div className="flex flex-wrap gap-2">
              {uploadGuidance.slice(0, 3).map((g: string, i: number) => (
                <span key={i} className="text-xs text-muted-foreground">• {g}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Hero CTA — Start New Sermon */}
      <Link
        to="/sermons"
        className="block group relative overflow-hidden rounded-2xl bg-primary text-primary-foreground p-7 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/15 animate-fade-in stagger-3"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-transparent to-black/10 pointer-events-none" />
        <div className="flex items-start justify-between relative">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Mic className="h-5 w-5 text-primary-foreground/70" />
              <span className="text-xs font-semibold uppercase tracking-wider bg-primary-foreground/15 text-primary-foreground/90 px-2.5 py-1 rounded-full">
                Sermon Builder
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight">Start a New Sermon</h2>
            <p className="text-primary-foreground/70 text-sm max-w-lg leading-relaxed">
              From idea to manuscript — guided by your voice model.
            </p>
          </div>
          <ArrowRight className="h-6 w-6 text-primary-foreground/50 group-hover:text-primary-foreground group-hover:translate-x-1.5 transition-all duration-300 mt-2 shrink-0" />
        </div>
      </Link>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in stagger-4">
        {[
          { title: "Guided Builder", icon: Mic, to: "/sermons", desc: "Full sermon workflow" },
          { title: "Quick Build", icon: Plus, to: "/sermons?mode=quick", desc: "One-step generation" },
          { title: "Knowledge Base", icon: Brain, to: "/knowledge", desc: "Upload & train" },
          { title: "My Sermons", icon: FileText, to: "/sermons?view=drafts", desc: "Saved drafts" },
        ].map((a) => (
          <Link key={a.title} to={a.to} className="glass-card-hover p-5 group flex flex-col items-center text-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center group-hover:bg-accent/15 transition-colors">
              <a.icon className="h-5 w-5 text-accent" />
            </div>
            <div>
              <span className="font-semibold text-foreground text-sm block">{a.title}</span>
              <span className="text-[11px] text-muted-foreground">{a.desc}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* Two-column: Recent Drafts + Improvement */}
      <div className="grid lg:grid-cols-3 gap-6 animate-fade-in stagger-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-foreground tracking-tight">Recent Sermons</h2>
            <Link to="/sermons?view=drafts" className="text-accent text-sm font-medium hover:underline underline-offset-4">View all</Link>
          </div>
          {sermonsLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="glass-card p-4 space-y-2.5"><div className="h-4 w-3/4 rounded skeleton-shimmer" /><div className="h-3 w-1/2 rounded skeleton-shimmer" /></div>)}</div>
          ) : sermons.length === 0 ? (
            <div className="glass-card p-8 text-center space-y-3">
              <PenTool className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-foreground">No sermons yet</h3>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">Start building your first message.</p>
              <Link to="/sermons"><Button className="bg-accent text-accent-foreground gap-2"><Plus className="h-4 w-4" /> Create First Sermon</Button></Link>
            </div>
          ) : (
            <div className="space-y-2">
              {sermons.slice(0, 5).map(s => (
                <Link key={s.id} to="/sermons?view=drafts" className="glass-card-hover p-4 flex items-center justify-between block">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-semibold text-foreground truncate">{s.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                      {s.scripture || "No scripture"} · <Clock className="h-3 w-3" /> {new Date(s.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <SermonStatusBadge status={s.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Improvement Dashboard */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground tracking-tight">Improvement</h2>
          <ImprovementDashboard />
        </div>
      </div>
    </div>
  );
}
