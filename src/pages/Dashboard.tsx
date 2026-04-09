import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, PenTool, Library, FileText, ArrowRight, Mic, Plus, Brain, Loader2, LogIn, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { useSermons } from "@/hooks/useSermons";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";
import { useProfile } from "@/hooks/useProfile";
import ContinueMessage from "@/components/sermon-builder/ContinueMessage";
import SermonStatusBadge from "@/components/sermon-builder/SermonStatusBadge";

const ministerActions = [
  { title: "Quick Build", icon: Plus, to: "/sermons?mode=quick" },
  { title: "Read Bible", icon: BookOpen, to: "/bible" },
  { title: "Knowledge Base", icon: Brain, to: "/knowledge" },
  { title: "Notes", icon: FileText, to: "/notes" },
];

const studyActions = [
  { title: "Read Bible", icon: BookOpen, to: "/bible" },
  { title: "Study Tools", icon: Brain, to: "/study" },
  { title: "Notes", icon: FileText, to: "/notes" },
  { title: "Library", icon: Library, to: "/library" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading: sermonsLoading } = useSermons();
  const { entries, isLoading: kbLoading } = useKnowledgeBase();
  const { profile, isLoading: profileLoading } = useProfile();

  // Redirect to onboarding if not completed
  useEffect(() => {
    if (user && !profileLoading && profile && !profile.onboarding_completed) {
      navigate("/onboarding");
    }
  }, [user, profile, profileLoading, navigate]);

  const displayName = profile?.display_name || user?.user_metadata?.display_name || "Minister";
  const isMinister = profile?.role === "minister";
  const lastDraft = sermons.find(s => s.status !== "ready" && s.status !== "archived");

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-8">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
            Welcome back, {displayName}
          </h1>
          <p className="text-muted-foreground mt-1.5 text-base">
            Prepare your heart. Prepare your message. Let the Spirit lead.
          </p>
        </div>
        {!user && (
          <Link to="/auth">
            <Button className="bg-accent text-accent-foreground gap-2">
              <LogIn className="h-4 w-4" /> Sign In
            </Button>
          </Link>
        )}
      </div>

      {/* Continue Message */}
      {lastDraft && <ContinueMessage sermon={lastDraft} />}

      {/* Hero CTA */}
      <Link
        to="/sermons"
        className="block group relative overflow-hidden rounded-2xl bg-primary text-primary-foreground p-7 md:p-8 transition-all hover:shadow-xl"
      >
        <div className="flex items-start justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Mic className="h-5 w-5 text-primary-foreground/70" />
              <span className="text-xs font-semibold uppercase tracking-wider bg-primary-foreground/15 text-primary-foreground/90 px-2.5 py-1 rounded-full">
                Guided Experience
              </span>
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold">
              Start a New Sermon
            </h2>
            <p className="text-primary-foreground/70 text-sm md:text-base max-w-lg">
              From idea to fully structured message — step by step with guided assistance.
            </p>
          </div>
          <ArrowRight className="h-6 w-6 text-primary-foreground/50 group-hover:text-primary-foreground group-hover:translate-x-1 transition-all mt-2 shrink-0" />
        </div>
      </Link>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(isMinister ? ministerActions : studyActions).map((a) => (
          <Link
            key={a.title}
            to={a.to}
            className="glass-card p-5 hover:shadow-md transition-all group flex flex-col items-center text-center gap-3"
          >
            <div className="h-11 w-11 rounded-xl bg-muted flex items-center justify-center">
              <a.icon className="h-5 w-5 text-accent" />
            </div>
            <span className="font-medium text-foreground text-sm">{a.title}</span>
          </Link>
        ))}
      </div>

      {/* Two-column: Recent Drafts + Knowledge Base */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Sermon Drafts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-foreground">
              Recent Sermon Drafts
            </h2>
            <Link to="/sermons?view=drafts" className="text-accent text-sm font-medium hover:underline">
              View all
            </Link>
          </div>
          {sermonsLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
            </div>
          ) : sermons.length === 0 ? (
            <div className="glass-card p-6 text-center">
              <p className="text-muted-foreground text-sm">No sermons yet. Start building your first message!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sermons.slice(0, 5).map((s) => (
                <Link
                  key={s.id}
                  to="/sermons?view=drafts"
                  className="glass-card p-4 flex items-center justify-between hover:shadow-sm hover:border-accent/20 transition-all block"
                >
                  <div>
                    <p className="font-display text-base font-semibold text-foreground">{s.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                      {s.scripture || "No scripture"} · {s.audience || "General"}
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(s.updated_at).toLocaleDateString()}
                      </span>
                    </p>
                  </div>
                  <SermonStatusBadge status={s.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Knowledge Base Summary */}
        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Knowledge Base
          </h2>
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Uploads</span>
              <span className="font-semibold text-foreground">
                {kbLoading ? "..." : `${entries.length} entries`}
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm text-muted-foreground">Voice Confidence</span>
                <span className="font-semibold text-foreground">
                  {entries.length >= 10 ? "85%" : entries.length >= 5 ? "65%" : `${Math.min(entries.length * 12, 40)}%`}
                </span>
              </div>
              <Progress value={entries.length >= 10 ? 85 : entries.length >= 5 ? 65 : Math.min(entries.length * 12, 40)} className="h-2" />
            </div>
            <p className="text-xs text-muted-foreground">
              {entries.length < 5
                ? "Upload more sermons to strengthen your voice profile"
                : "Good foundation for voice matching"}
            </p>
            <Link to="/knowledge">
              <Button variant="outline" size="sm" className="w-full mt-2">
                Manage Uploads
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
