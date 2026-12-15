import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Mic, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import type { SermonRow } from "@/hooks/useSermons";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import CoachPanel from "@/components/sermon-builder/workspace/CoachPanel";
import BuilderSheet from "@/components/sermon-builder/BuilderSheet";
import { BurdenCard, RecentMessages, StartIntro } from "@/components/sermon-builder/BuilderParts";

interface MobileSermonBuilderProps {
  /** Which screen is showing: waiting on the saved session, the start screen, a build in progress, or the workspace. */
  phase: "wait" | "start" | "building" | "work";

  // State
  sermon: GeneratedSermon | null;
  activeSermonId: string | null;
  draftTitle: string;
  draftSections: DraftSection[];
  isGenerating: boolean;

  // Sermons list
  sermons: SermonRow[];
  onLoadSermon: (row: SermonRow) => void;

  // Actions
  onBack: () => void;
  onGenerate: (burden: string, scripture: string) => void;
  /** A scripture to begin with (the `?scripture=` hand-off). */
  initialScripture?: string;
  /** A build was refused because the period's limit is used up. */
  limitHit?: boolean;

  // CoachPanel props (passthrough)
  onRegenerateSection: (section: string, corrections: string[]) => Promise<void>;
  onRegenerateSermon: (corrections: string[]) => Promise<void>;
  onSendToSection: (sectionId: string, content: string) => void;
  onConvertToDraft: (map: Partial<Record<string, string>>) => void;
  onApplyEdit?: (sectionId: string, newContent: string) => void;
  onSnapshotForUndo?: (editCount: number) => void;
  onUndo?: () => number;
  canUndo?: boolean;
  regenProgressLabel?: string | null;
  onInitialBuild: (prompt: string) => Promise<void>;
  isRegenerating: boolean;
  pendingCoachPrompt: { text: string; key: number } | null;

  // What is raised over the page. The page owns it, so the dock's tabs can open it too.
  assistantOpen: boolean;
  onAssistant: (open: boolean) => void;
  onMore: () => void;

  // Pieces the page builds once and both layouts draw
  /** Under the lede on the start screen, and above the draft in the workspace: the study hand-off banner. */
  intro?: ReactNode;
  /** "What kind of preacher are you?" — shown before a first message when there is no voice profile yet. */
  starterSlot?: ReactNode;
  /** Message type and Voice reference, as the two rows under the burden card. */
  styleSlot?: ReactNode;
  /** Credits a new draft uses at the current settings, shown on Generate. */
  creditCost?: number;
  /** The same two pickers, as pills for the workspace bar. */
  barSlot?: ReactNode;
  /** The build card (progress, or the failure with its two ways out). */
  buildSlot?: ReactNode;
  /** The manuscript or the outline. */
  draftSlot?: ReactNode;
}

/**
 * How tall the dock is right now, or null when it is not on screen (it steps
 * aside while the keyboard is up). The ask row sits directly on top of it.
 */
function useDockHeight() {
  const [height, setHeight] = useState<number | null>(64);
  useEffect(() => {
    let observer: ResizeObserver | undefined;
    let watched: Element | null = null;
    const sync = () => {
      const dock = document.querySelector<HTMLElement>(".mos-mobile-nav");
      if (dock !== watched) {
        observer?.disconnect();
        watched = dock;
        if (dock && typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(() => setHeight(dock.offsetHeight));
          observer.observe(dock);
        }
      }
      setHeight(dock ? dock.offsetHeight : null);
    };
    sync();
    const host = document.querySelector(".ministry-app") ?? document.body;
    const mutations = new MutationObserver(sync);
    mutations.observe(host, { childList: true });
    return () => { observer?.disconnect(); mutations.disconnect(); };
  }, []);
  return height;
}

/**
 * The Message Builder on a phone: the start screen, the build, and the workspace
 * with the assistant in a sheet and an ask row resting on the dock.
 */
export default function MobileSermonBuilder(props: MobileSermonBuilderProps) {
  const {
    phase, sermon, activeSermonId, draftTitle, draftSections, isGenerating, sermons, onLoadSermon, onBack,
    onGenerate, initialScripture = "", limitHit = false,
    onRegenerateSection, onRegenerateSermon, onSendToSection, onConvertToDraft,
    onApplyEdit, onSnapshotForUndo, onUndo, canUndo, onInitialBuild, isRegenerating,
    regenProgressLabel, pendingCoachPrompt,
    assistantOpen, onAssistant, onMore,
    intro, starterSlot, styleSlot, creditCost, barSlot, buildSlot, draftSlot,
  } = props;

  // Start screen form state
  const [burden, setBurden] = useState("");
  const [scriptureInput, setScriptureInput] = useState(initialScripture);
  const [recording, setRecording] = useState(false);
  // Bumped by the "Quick actions" button so the assistant opens with them showing.
  const [quickSignal, setQuickSignal] = useState(0);
  const dockHeight = useDockHeight();

  const handleGenerate = () => {
    if (!burden.trim()) {
      toast.error("Add your burden first");
      return;
    }
    onGenerate(burden.trim(), scriptureInput.trim());
  };

  const handleVoiceBurden = async () => {
    // Use Web Speech API where available, otherwise just toggle a label.
    const SR =
      (typeof window !== "undefined" && (window as any).SpeechRecognition) ||
      (typeof window !== "undefined" && (window as any).webkitSpeechRecognition);
    if (!SR) {
      toast.error("Voice input isn't supported on this device");
      return;
    }
    try {
      const recognition = new SR();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => setRecording(true);
      recognition.onerror = () => setRecording(false);
      recognition.onend = () => setRecording(false);
      recognition.onresult = (e: any) => {
        const transcript = e.results?.[0]?.[0]?.transcript || "";
        if (transcript) setBurden((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      recognition.start();
    } catch {
      setRecording(false);
      toast.error("Couldn't start voice input");
    }
  };

  return (
    <div className={cn("mx mx-main mos-builder", phase === "work" && "mx-reading")} data-phase={phase}>
      {phase === "wait" && <div className="mx-ecol mos-builder-wait" aria-busy="true" aria-label="Opening the Message Builder"><i /><i /><i /></div>}

      {/* ── Start: the burden, a scripture, the two settings, recent messages ── */}
      {phase === "start" && (
        <div className="mx-ecol mx-enter mos-builder-startcol">
          <StartIntro>{intro}</StartIntro>
          {starterSlot && <div>{starterSlot}</div>}
          <BurdenCard
            burden={burden}
            onBurdenChange={setBurden}
            scripture={scriptureInput}
            onScriptureChange={setScriptureInput}
            onSubmit={handleGenerate}
            busy={isGenerating}
            limitHit={limitHit}
            creditCost={creditCost}
            mic={
              <button type="button" className="mx-mic" onClick={handleVoiceBurden} aria-pressed={recording}>
                <Mic /><span>{recording ? "Listening…" : "Speak"}</span>
              </button>
            }
          />
          {styleSlot}
          <RecentMessages sermons={sermons} onOpen={onLoadSermon} />
        </div>
      )}

      {/* ── Building ── */}
      {phase === "building" && buildSlot}

      {/* ── Workspace: the bar, the draft, and the ask row on the dock ── */}
      {phase === "work" && (
        <>
          <div className="mx-bbar">
            <button type="button" className="mx-icon-btn mx-phoneonly" onClick={onBack} aria-label="Back to start">
              <ArrowLeft strokeWidth={2} />
            </button>
            {barSlot}
          </div>
          {intro && <div className="mos-builder-workbanner">{intro}</div>}
          {draftSlot}
          {dockHeight !== null && (
            <div className="mx-peek mos-builder-peek" style={{ bottom: dockHeight }}>
              <button type="button" className="mx-askb" onClick={() => onAssistant(true)}>
                <Mic /><span>Ask, refine, or reshape…</span>
              </button>
              <button type="button" className="mx-pc" onClick={() => { setQuickSignal((n) => n + 1); onAssistant(true); }}>
                Quick actions
              </button>
              <button type="button" className="mos-builder-pmore" onClick={onMore} aria-label="More" title="More">
                <MoreHorizontal />
              </button>
            </div>
          )}
        </>
      )}

      {/* The assistant. Kept mounted while its sheet is down, so the thread, the edit
          memory and a section's "what would you like to change?" are still there
          when it is raised again. */}
      <BuilderSheet
        open={assistantOpen && phase === "work"}
        onClose={() => onAssistant(false)}
        label="Message Assistant"
        eyebrow="Preach"
        title={draftTitle || sermon?.title || "Untitled Message"}
        keepMounted
        className="mos-builder-assistsheet"
      >
        <CoachPanel
          sermon={sermon ?? null}
          sermonId={activeSermonId}
          onRegenerateSection={sermon ? onRegenerateSection : undefined}
          onRegenerateSermon={sermon ? onRegenerateSermon : undefined}
          isRegenerating={isRegenerating}
          onSendToSection={onSendToSection}
          draftSections={draftSections}
          onInitialBuild={onInitialBuild}
          isGenerating={isGenerating}
          onConvertToDraft={onConvertToDraft}
          onApplyEdit={onApplyEdit}
          onSnapshotForUndo={onSnapshotForUndo}
          onUndo={onUndo}
          canUndo={canUndo}
          regenProgressLabel={regenProgressLabel}
          pendingAutoPrompt={pendingCoachPrompt}
          quickSignal={quickSignal}
          // Once an edit has landed, step aside so the page it changed can be seen.
          onAutoCollapse={() => onAssistant(false)}
        />
      </BuilderSheet>
    </div>
  );
}
