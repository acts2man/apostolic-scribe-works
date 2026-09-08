import { useState, useEffect } from "react";
import {
  BookOpen, Search, Layers, Map, Link2, Palette, User,
  Clock, Plus, Trash2, Folder, FolderOpen, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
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

const MODE_FOLDER_LABELS: Record<StudyMode, string> = {
  verse: "Verse Studies",
  word: "Word Studies",
  passage: "Passage Studies",
  context: "Context Studies",
  chain: "Chain Studies",
  theme: "Theme Studies",
  character: "Character Studies",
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
  const [studies, setStudies] = useState<SavedStudy[]>([]);
  const [recentOpen, setRecentOpen] = useState(false);
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});

  const fetchStudies = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("study_entries" as any)
      .select("id, title, study_mode, created_at, input_text")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100) as any;
    if (data) setStudies(data);
  };

  useEffect(() => {
    fetchStudies();
  }, [user]);

  const handleDelete = async (e: React.MouseEvent, studyId: string) => {
    e.stopPropagation();
    try {
      const { error } = await supabase
        .from("study_entries" as any)
        .delete()
        .eq("id", studyId) as any;
      if (error) throw error;
      setStudies(prev => prev.filter(s => s.id !== studyId));
      toast.success("Study deleted");
    } catch {
      toast.error("Failed to delete study");
    }
  };

  const toggleFolder = (key: string) =>
    setOpenFolders(prev => ({ ...prev, [key]: !prev[key] }));

  const modes = Object.keys(MODE_LABELS) as StudyMode[];

  // Group studies by mode for subfolders
  const studiesByMode: Record<string, SavedStudy[]> = {};
  for (const s of studies) {
    const m = s.study_mode || "verse";
    if (!studiesByMode[m]) studiesByMode[m] = [];
    studiesByMode[m].push(s);
  }

  const recentStudies = studies.slice(0, 20);

  const StudyItem = ({ study }: { study: SavedStudy }) => (
    <div className="group flex items-start gap-1 pl-6 pr-2">
      <button
        onClick={() => onLoadStudy?.(study)}
        className="flex-1 text-left px-2 py-1.5 rounded-lg text-xs text-sidebar-foreground/55 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all leading-snug break-words whitespace-normal"
      >
        {study.title || study.input_text}
      </button>
      <button
        onClick={(e) => handleDelete(e, study.id)}
        className="shrink-0 mt-1.5 p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-destructive/15 hover:text-destructive transition-all"
        title="Delete study"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </div>
  );

  const FolderHeader = ({
    isOpen,
    icon: Icon,
    label,
    count,
  }: {
    isOpen: boolean;
    icon: React.ComponentType<any>;
    label: string;
    count: number;
  }) => (
    <div className="flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all">
      <ChevronRight
        className={`h-3 w-3 shrink-0 transition-transform ${isOpen ? "rotate-90" : ""}`}
      />
      {isOpen ? (
        <FolderOpen className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/60" />
      ) : (
        <Icon className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/60" />
      )}
      <span className="flex-1 text-left truncate">{label}</span>
      <span className="text-[10px] text-sidebar-foreground/40 tabular-nums">{count}</span>
    </div>
  );

  return (
    <aside className="mos-study-sidebar w-full h-full flex flex-col bg-sidebar text-sidebar-foreground">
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

          {/* Library */}
          <div>
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 font-medium px-4 mb-2">
              Library
            </p>

            {studies.length === 0 ? (
              <p className="text-[10px] text-sidebar-foreground/30 px-4">No saved studies yet</p>
            ) : (
              <div className="space-y-0.5 px-1">
                {/* Recent folder */}
                <Collapsible open={recentOpen} onOpenChange={setRecentOpen}>
                  <CollapsibleTrigger asChild>
                    <button className="w-full">
                      <FolderHeader
                        isOpen={recentOpen}
                        icon={Clock}
                        label="Recent Studies"
                        count={recentStudies.length}
                      />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="space-y-0.5 mt-0.5">
                      {recentStudies.map((study) => (
                        <StudyItem key={`recent-${study.id}`} study={study} />
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* By-mode subfolders */}
                {modes.map((mode) => {
                  const list = studiesByMode[mode] || [];
                  if (list.length === 0) return null;
                  const isOpen = !!openFolders[mode];
                  const Icon = MODE_ICONS[mode];
                  return (
                    <Collapsible
                      key={mode}
                      open={isOpen}
                      onOpenChange={() => toggleFolder(mode)}
                    >
                      <CollapsibleTrigger asChild>
                        <button className="w-full">
                          <FolderHeader
                            isOpen={isOpen}
                            icon={Icon}
                            label={MODE_FOLDER_LABELS[mode]}
                            count={list.length}
                          />
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="space-y-0.5 mt-0.5">
                          {list.map((study) => (
                            <StudyItem key={`${mode}-${study.id}`} study={study} />
                          ))}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </aside>
  );
}
