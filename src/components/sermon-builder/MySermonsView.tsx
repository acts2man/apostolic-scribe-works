import { ScrollText, Trash2, Edit, Clock, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import SermonStatusBadge from "./SermonStatusBadge";
import { useNavigate } from "react-router-dom";

interface MySermonsViewProps {
  onLoadSermon: (sermon: SermonRow) => void;
}

export default function MySermonsView({ onLoadSermon }: MySermonsViewProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { sermons, isLoading, deleteSermon } = useSermons();

  if (!user) {
    return (
      <div className="glass-card p-8 text-center space-y-4">
        <ScrollText className="h-12 w-12 text-muted-foreground mx-auto" />
        <h2 className="font-display text-xl font-bold text-foreground">Sign in to view your sermons</h2>
        <p className="text-muted-foreground text-sm">Your saved sermon drafts will appear here.</p>
        <Button onClick={() => navigate("/auth")} className="bg-primary text-primary-foreground">
          Sign In
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="glass-card p-8 text-center space-y-4">
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-muted/30 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (sermons.length === 0) {
    return (
      <div className="glass-card p-8 text-center space-y-4">
        <ScrollText className="h-12 w-12 text-muted-foreground mx-auto" />
        <h2 className="font-display text-xl font-bold text-foreground">No sermons yet</h2>
        <p className="text-muted-foreground text-sm">
          Use the Guided Builder or Quick Build to create your first message.
        </p>
        <Button onClick={() => navigate("/sermons")} className="bg-accent text-accent-foreground">
          Start Building
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sermons.map((sermon) => (
        <div
          key={sermon.id}
          className="glass-card p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-accent/30 transition-colors"
        >
          <div className="flex-1 min-w-0 space-y-1">
            <h3 className="font-display font-bold text-foreground truncate">{sermon.title}</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {sermon.topic && (
                <span className="bg-accent/10 text-accent px-2 py-0.5 rounded-full">{sermon.topic}</span>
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
              className="gap-1.5"
              onClick={() => onLoadSermon(sermon)}
            >
              <Edit className="h-3.5 w-3.5" /> Open
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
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
