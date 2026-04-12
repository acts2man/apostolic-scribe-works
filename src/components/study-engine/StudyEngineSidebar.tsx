import { useState, useEffect } from "react";
import {
  BookOpen, Search, Layers, Map, Link2, Palette, User,
  Clock, Bookmark, Plus, FileText, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { StudyMode } from "@/hooks/useStudyEngine";

const MODE_ICONS: Record<StudyMode, React.ComponentType<any>> = {
  verse: BookOpen,
  word: Search,
  passage: Layers,
  context: Map,
  chain: Link2,
  theme: Palette,
  character: User,
};

const MODE_LABELS: Record<StudyMode, string> = {
  verse: "Verse Study",
  word: "Word Study",
  passage: "Passage Study",
  context: "Context Study",
  chain: "Chain / List Study",
  theme: "Theme Study",
  character: "Character Study",
};

interface SavedStudy {
  id: string;
  title: string;
  study_mode: string;
  created_at: string;
  input_text: string;
}

interface StudyEngineSidebarProps {
  activeMode: StudyMode;
  onModeChange: (mode: StudyMode) => void;
  onNewStudy: () => void;
  onLoadStudy?: (study: SavedStudy) => void;
}

export default function StudyEngineSidebar({ activeMode, onModeChange, onNewStudy, onLoadStudy }: StudyEngineSidebarProps) {
  const { user } = useAuth();
  const [recentStudies, setRecentStudies] = useState<SavedStudy[]>([]);
  const [savedStudies, setSavedStudies] = useState<SavedStudy[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchStudies = async () => {
      const { data } = await supabase
        .from("study_entries" as any)
        .select("id, title, study_mode, created_at, input_text")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10) as any;
      if (data) {
        setRecentStudies(data.slice(0, 5));
        setSavedStudies(data);
      }
    };
    fetchStudies();
  }, [user]);

  const modes = Object.keys(MODE_LABELS) as StudyMode[];

  return (
    <aside className="w-full h-full flex flex-col bg-sidebar text-sidebar-foreground">
      {/* Logo / Title */}
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-sidebar-primary/15 flex items-center justify-center">
            <BookOpen className="h-4.5 w-4.5 text-sidebar-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-sidebar-foreground">Study Engine</h2>
            <p className="text-[10px] text-sidebar-foreground/50">Scripture research workspace</p>
          </div>
        </div>
      </div>

      <Separator className="bg-sidebar-border" />

      <ScrollArea className="flex-1">
        <div className="px-3 py-4 space-y-6">
          {/* Quick Actions */}
          <div className="px-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onNewStudy}
              className="w-full justify-start gap-2 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent rounded-xl h-8"
            >
              <Plus className="h-3.5 w-3.5" /> New Study
            </Button>
          </div>

          {/* Study Modes */}
          <div>
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 font-medium px-4 mb-2">
              Study Modes
            </p>
            <div className="space-y-0.5">
              {modes.map((mode) => {
                const Icon = MODE_ICONS[mode];
                const isActive = activeMode === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => onModeChange(mode)}
                    className={`w-full flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
                      isActive
                        ? "bg-sidebar-primary/15 text-sidebar-primary"
                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{MODE_LABELS[mode]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <Separator className="bg-sidebar-border" />

          {/* Recent Studies */}
          <div>
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 font-medium px-4 mb-2">
              <Clock className="h-3 w-3 inline mr-1" /> Recent
            </p>
            {recentStudies.length === 0 ? (
              <p className="text-[10px] text-sidebar-foreground/30 px-4">No recent studies</p>
            ) : (
              <div className="space-y-0.5">
                {recentStudies.map((study) => (
                  <button
                    key={study.id}
                    onClick={() => onLoadStudy?.(study)}
                    className="w-full text-left px-4 py-1.5 rounded-xl text-xs text-sidebar-foreground/55 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all truncate"
                  >
                    {study.title || study.input_text}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Saved Studies */}
          {savedStudies.length > 5 && (
            <div>
              <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 font-medium px-4 mb-2">
                <Bookmark className="h-3 w-3 inline mr-1" /> Saved
              </p>
              <div className="space-y-0.5">
                {savedStudies.slice(5).map((study) => (
                  <button
                    key={study.id}
                    onClick={() => onLoadStudy?.(study)}
                    className="w-full text-left px-4 py-1.5 rounded-xl text-xs text-sidebar-foreground/55 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all truncate"
                  >
                    {study.title || study.input_text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
