import { useState } from "react";
import {
  BookOpen, Search, Layers, Map, Link2, Palette, User,
  Clock, Plus, Trash2, FolderOpen, ChevronRight, Zap, Footprints, Sparkles, PencilLine,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { StudyMode } from "@/hooks/useStudyEngine";
import { Hint } from "@/components/ui/hint";
import { STUDY_MODE_TEXT } from "@/lib/hints";
import type { SavedStudy } from "./useSavedStudies";

const MODE_ICONS: Record<StudyMode, React.ComponentType<any>> = {
  verse: BookOpen,
  word: Search,
  passage: Layers,
  context: Map,
  chain: Link2,
  theme: Palette,
  character: User,
  word_journey: Footprints,
  type_shadow: Sparkles,
  guided: PencilLine,
};

const MODE_LABELS: Record<StudyMode, string> = {
  verse: "Verse Study",
  word: "Word Study",
  passage: "Passage Study",
  context: "Context Study",
  chain: "Chain / List Study",
  theme: "Theme Study",
  character: "Character Study",
  word_journey: "Follow a Word",
  type_shadow: "Type & Shadow",
  guided: "Guided Study",
};

const MODE_FOLDER_LABELS: Record<StudyMode, string> = {
  verse: "Verse Studies",
  word: "Word Studies",
  passage: "Passage Studies",
  context: "Context Studies",
  chain: "Chain Studies",
  theme: "Theme Studies",
  character: "Character Studies",
  word_journey: "Word Journeys",
  type_shadow: "Types & Shadows",
  guided: "Guided Studies",
};

interface StudyEngineSidebarProps {
  activeMode: StudyMode;
  onModeChange: (mode: StudyMode) => void;
  onNewStudy: () => void;
  onLoadStudy?: (study: SavedStudy) => void;
  /** The saved studies (the page loads them once, with useSavedStudies). */
  studies: SavedStudy[];
  onDeleteStudy: (studyId: string) => void;
}

/**
 * The Study Engine's own sidebar: start a new study, pick one of the seven
 * modes, and open or delete a saved study from the library.
 */
export default function StudyEngineSidebar({ activeMode, onModeChange, onNewStudy, onLoadStudy, studies, onDeleteStudy }: StudyEngineSidebarProps) {
  const [recentOpen, setRecentOpen] = useState(false);
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>({});

  const handleDelete = (e: React.MouseEvent, studyId: string) => {
    e.stopPropagation();
    onDeleteStudy(studyId);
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

  const studyItem = (study: SavedStudy, key: string) => (
    <div key={key} className="mos-eside-study">
      <button type="button" onClick={() => onLoadStudy?.(study)}>
        {study.title || study.input_text}
      </button>
      <button type="button" onClick={(e) => handleDelete(e, study.id)} title="Delete study" aria-label={`Delete ${study.title || study.input_text}`}>
        <Trash2 />
      </button>
    </div>
  );

  // Plain functions, not components: a component declared in here would be a new
  // type on every render and remount the folder each time.
  const folder = (
    isOpen: boolean,
    onOpenChange: (open: boolean) => void,
    Icon: React.ComponentType<any>,
    label: string,
    list: SavedStudy[],
    keyPrefix: string,
  ) => (
    <Collapsible key={keyPrefix} open={isOpen} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild>
        <button type="button" className="mos-eside-it">
          <ChevronRight className="mos-eside-chev" />
          {isOpen ? <FolderOpen /> : <Icon />}
          <span>{label}</span>
          <b>{list.length}</b>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        {list.map((study) => studyItem(study, `${keyPrefix}-${study.id}`))}
      </CollapsibleContent>
    </Collapsible>
  );

  return (
    <aside className="mx mos-eside" aria-label="Study modes and library">
      <div className="mos-eside-head">
        <span className="mx-mark"><Zap /></span>
        <div>
          <strong>Study Engine</strong>
          <small>Scripture research workspace</small>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="mos-eside-in">
          <button type="button" className="mx-btn mx-ghost mos-eside-new" onClick={onNewStudy}>
            <Plus /> New Study
          </button>

          {/* Study Modes */}
          <p className="mx-label">Study Modes</p>
          {modes.map((mode) => {
            const Icon = MODE_ICONS[mode];
            return (
              <Hint key={mode} title={MODE_LABELS[mode]} text={STUDY_MODE_TEXT[mode]} side="right">
                <button
                  type="button"
                  className="mos-eside-it"
                  aria-pressed={activeMode === mode}
                  onClick={() => onModeChange(mode)}
                >
                  <Icon />
                  <span>{MODE_LABELS[mode]}</span>
                </button>
              </Hint>
            );
          })}

          {/* Library */}
          <p className="mx-label">Library</p>
          {studies.length === 0 ? (
            <p className="mos-eside-none">No saved studies yet</p>
          ) : (
            <>
              {folder(recentOpen, setRecentOpen, Clock, "Recent Studies", recentStudies, "recent")}
              {modes.map((mode) => {
                const list = studiesByMode[mode] || [];
                if (list.length === 0) return null;
                return folder(!!openFolders[mode], () => toggleFolder(mode), MODE_ICONS[mode], MODE_FOLDER_LABELS[mode], list, mode);
              })}
            </>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
