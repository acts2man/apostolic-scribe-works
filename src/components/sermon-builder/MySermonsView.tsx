import { ScrollText, Trash2, Edit, Clock, BookOpen, PenTool, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import LoadFailed from "@/components/LoadFailed";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import SermonStatusBadge from "./SermonStatusBadge";

interface MySermonsViewProps {
  onLoadSermon: (sermon: SermonRow) => void;
}

function SkeletonRow() {
  return (
    <div className="glass-card p-5 space-y-2">
      <div className="h-4 w-2/3 rounded skeleton-shimmer" />
      <div className="h-3 w-1/3 rounded skeleton-shimmer" />
    </div>
  );
}

export default function MySermonsView({ onLoadSermon }: MySermonsViewProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading, error, refetch, deleteSermon } = useSermons();

  if (!user) {
    return (
      <div className="glass-card p-10 text-center space-y-4 animate-fade-in">
        <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mx-auto">
          <ScrollText className="h-7 w-7 text-muted-foreground" />
        </div>
        <h2 className="font-display text-xl font-bold text-foreground">Sign in to view your sermons</h2>
        <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
          Your saved sermon drafts and completed messages will appear here.
        </p>
        <Button onClick={() => navigate("/auth")} className="bg-accent text-accent-foreground gap-2">
          Sign In
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3 animate-fade-in">
        {[1, 2, 3].map(i => <SkeletonRow key={i} />)}
      </div>
    );
  }

  // Checked before the empty state on purpose: a failed load previously fell
  // through to "No sermons yet", which reads as lost work.
  if (error) {
    return (
      <LoadFailed what="your sermons" error={error} onRetry={() => refetch()} />
    );
  }

  if (sermons.length === 0) {
    return (
      <div className="glass-card p-10 text-center space-y-4 animate-fade-in">
        <div className="h-16 w-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto">
          <PenTool className="h-7 w-7 text-accent" />
        </div>
        <h2 className="font-display text-xl font-bold text-foreground">No sermons yet</h2>
        <p className="text-muted-foreground text-sm max-w-sm mx-auto leading-relaxed">
          Use the Message Builder to create your first message. It will appear here for easy access.
        </p>
        <Button onClick={() => navigate("/sermons")} className="bg-accent text-accent-foreground gap-2">
          <Plus className="h-4 w-4" /> Start Building
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-fade-in">
      {sermons.map((sermon, i) => (
        <div
          key={sermon.id}
          className={`glass-card-hover p-5 flex flex-col sm:flex-row sm:items-center gap-4 animate-fade-in stagger-${Math.min(i + 1, 5)}`}
        >
          <div className="flex-1 min-w-0 space-y-1">
            <h3 className="font-display font-bold text-foreground truncate tracking-tight">{sermon.title}</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {sermon.topic && (
                <span className="bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">{sermon.topic}</span>
              )}
              {sermon.scripture && (
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3 w-3" /> {sermon.scripture}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(sermon.updated_at).toLocaleDateString()}
              </span>
              <SermonStatusBadge status={sermon.status} />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 hover:border-accent/30 transition-colors"
              onClick={() => onLoadSermon(sermon)}
            >
              <Edit className="h-3.5 w-3.5" /> Open
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive/70 hover:text-destructive hover:bg-destructive/10 transition-colors"
              onClick={() => deleteSermon.mutate(sermon.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
