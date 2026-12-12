import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen, PenLine, FileText, ArrowRight, Mic, Plus, Brain, LogIn, Clock,
  TrendingUp, Zap, ChevronRight, ScrollText, HandHeart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSermons } from "@/hooks/useSermons";
import LoadFailed from "@/components/LoadFailed";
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
  const { sermons, isLoading: sermonsLoading, error: sermonsError, refetch: refetchSermons } = useSermons();
  const { entries, error: entriesError, refetch: refetchEntries } = useKnowledgeBase();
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


  const greeting = new Date().getHours()<12?"Good morning":new Date().getHours()<18?"Good afternoon":"Good evening";
  const firstName=(userProfile?.display_name||user?.user_metadata?.display_name||"").split(" ")[0];
  if (!showDashboard) return <div className="space-y-6"><div className="h-20 w-2/3 rounded-xl bg-muted/50 animate-pulse"/><div className="grid md:grid-cols-3 gap-4">{[1,2,3].map(i=><div key={i} className="h-24 rounded-xl bg-muted/50 animate-pulse"/>)}</div><div className="h-64 rounded-2xl bg-muted/50 animate-pulse"/></div>;
  // The dashboard aggregates seven sources. One failing read should not blank
  // the whole page, so this is a banner above the content rather than a
  // replacement for it — the panels that did load still render below.
  const loadFailure = sermonsError ?? entriesError ?? null;

  return <div className="space-y-7">
    {loadFailure && (
      <LoadFailed
        what="some of your dashboard"
        error={loadFailure}
        onRetry={() => {
          // The banner covers either source, so retry both. Retrying only
          // sermons left a dead button whenever the knowledge base was the
          // one that failed.
          void Promise.all([refetchSermons(), refetchEntries()]);
        }}
        variant="inline"
      />
    )}
    <section className="mos-ui mos-ui-hero">
      <p className="mos-eyebrow">Your ministry workspace</p>
      <h2>{firstName ? <>{greeting}, <em>{firstName}</em>.</> : <>Make space for <em>the work</em>.</>}</h2>
      <p className="mos-ui-hero-lede">Where would you like to begin today?</p>
      <div className="mos-ui-stats">
        {statCards.map(card => (
          <div className="mos-ui-stats-item" key={card.label}>
            <strong>{card.value}</strong>
            <span>{card.label}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 mt-7">
        <Link to="/sermons" className="mos-btn mos-btn-gold"><Plus size={16}/>New message</Link>
      </div>
    </section>
    {user && stats && <ReEngagementPrompt stats={stats}/>}
    <div className="mos-dashboard-launchers">
      {[{to:"/bible",icon:BookOpen,title:"Open the Word",sub:"Read, explore, and go deeper"},{to:"/sermons",icon:PenLine,title:"Develop your message",sub:"Bring the burden. Find the thread."},{to:"/victory",icon:HandHeart,title:"Continue your walk",sub:"Reflect, grow, and walk in victory"}].map(x=><Link key={x.to} to={x.to} className="mos-launcher"><span className="mos-icon"><x.icon/></span><div><strong>{x.title}</strong><p>{x.sub}</p></div><ArrowRight/></Link>)}
    </div>
        <div className="mos-dashboard-panels">
      <section className="mos-panel"><div className="mos-panel-header"><h2>Your recent messages</h2><Link to="/sermons?view=drafts">View all</Link></div>
        {sermons.length===0?<div className="mos-empty"><PenLine/><h3>Every message begins somewhere.</h3><p>Bring a scripture, a thought, or the burden on your heart.</p><Link to="/sermons" className="mos-btn mos-btn-light">Begin your first message <ArrowRight/></Link></div>:<div>{sermons.slice(0,6).map(s=><Link key={s.id} to="/sermons?view=drafts" className="mos-sermon-row"><span className="mos-sermon-row-icon"><ScrollText size={18}/></span><div className="min-w-0 flex-1"><strong>{s.title}</strong><p>{s.scripture||"Message draft"}<span> · {new Date(s.updated_at).toLocaleDateString()}</span></p></div><SermonStatusBadge status={s.status}/><ChevronRight size={15}/></Link>)}</div>}
      </section>
      <section className="mos-panel"><div className="mos-panel-header"><h2>Within reach</h2><span className="mos-eyebrow text-muted-foreground">Your tools</span></div>
        {[{to:"/study-engine",icon:Zap,title:"Study Engine",sub:"Follow a question into a deeper study"},{to:"/knowledge?tab=report",icon:Mic,title:"Voice report",sub:"How the system reads the way you preach"},{to:"/knowledge",icon:Brain,title:"Knowledge Base",sub:"Your sermons, notes, and source material"},{to:"/notes",icon:FileText,title:"Notes & Workspace",sub:"Keep the thoughts worth coming back to"},{to:"/victory/checkin",icon:HandHeart,title:"Victory check-in",sub:"A moment to pause and reflect"}].map(x=><Link className="mos-tool-row" to={x.to} key={x.to}><x.icon/><div><strong>{x.title}</strong><p>{x.sub}</p></div><ChevronRight/></Link>)}
      </section>
    </div>
    {user&&stats&&<><div className="mos-section-label"><span>Your rhythm</span><div/></div><div className="grid grid-cols-1 md:grid-cols-3 gap-4"><DailyCheckin onCheckin={mood=>dailyCheckin.mutate(mood)} isLoading={dailyCheckin.isPending} completed={!!stats.todayCheckin} completedMood={stats.todayCheckin?.mood}/><WeeklyReset currentFocus={stats.weeklyFocus} onSetFocus={f=>setWeeklyFocus.mutate(f)} isLoading={setWeeklyFocus.isPending}/><ContextualSuggestions stats={stats}/></div></>}
    {user&&snapshot&&<div className="grid grid-cols-1 md:grid-cols-2 gap-4"><FormationInsightPanel snapshot={snapshot} previousCategories={previousCategories}/><WeeklyFormationSummary snapshot={snapshot}/></div>}
    {user&&stats&&<GrowthStats stats={stats}/>}
    {!user&&<div className="mos-signin-panel"><div><h2>A workspace that grows with you.</h2><p>Sign in to save your messages, build your voice profile, and continue your journey.</p></div><Link to="/auth" className="mos-btn mos-btn-gold">Sign in <ArrowRight/></Link></div>}
  </div>;
}
