import { useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import {
  ArrowLeft, Mic, Zap, ChevronRight, MoreHorizontal, MessageSquare,
  Edit, Loader2, X, Save, Copy, Trash2, Share2, Check, Compass,
} from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import type { SermonRow } from "@/hooks/useSermons";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import CoachPanel from "@/components/sermon-builder/workspace/CoachPanel";
import SermonStatusBadge from "@/components/sermon-builder/SermonStatusBadge";
import SermonProgress from "@/components/sermon-builder/SermonProgress";

const PROGRESS_LABELS = ["Burden", "Structure", "Revelation", "Draft", "Voice", "Validate", "Format"];

interface MobileSermonBuilderProps {
  // State
  sermon: GeneratedSermon | null;
  activeSermonId: string | null;
  draftTitle: string;
  draftSections: DraftSection[];
  anchorStatement: string;
  currentStatus: string;
  setCurrentStatus: (s: string) => void;
  isGenerating: boolean;
  generationPhase?: string;
  animatedStep: number;
  progressComplete: boolean;
  progressError: boolean;
  showProgressOverlay: boolean;
  isSaving: boolean;
  lastSaved: Date | null;
  saveError?: boolean;

  // Sermons list
  sermons: SermonRow[];
  onLoadSermon: (row: SermonRow) => void;

  // Actions
  onBack: () => void;
  onGenerate: (burden: string, scripture: string) => void;
  onSave: () => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
  onOpenPreach: () => void;
  onSectionContentChange: (sectionId: string, content: string) => void;

  // CoachPanel props (passthrough)
  onRegenerateSection: (section: string, corrections: string[]) => Promise<void>;
  onRegenerateSermon: (corrections: string[]) => Promise<void>;
  onSendToSection: (sectionId: string, content: string) => void;
  onConvertToDraft: (map: Partial<Record<string, string>>) => void;
  onRequestSectionRefine: (sectionId: string, instruction: string, editType?: "retone" | "add" | "weave", textToWeave?: string) => Promise<void>;
  onRetoneWholeMessage?: (instruction: string) => Promise<void> | void;
  regenProgressLabel?: string | null;
  onInitialBuild: (prompt: string) => Promise<void>;
  isRegenerating: boolean;
  pendingCoachPrompt: { text: string; key: number } | null;
  /** Per-sermon preaching-style picker, rendered above the Generate button. */
  styleSlot?: ReactNode;
}

type Screen = "start" | "manuscript" | "section-editor" | "preach";

export default function MobileSermonBuilder(props: MobileSermonBuilderProps) {
  const {
    sermon, activeSermonId, draftTitle, draftSections, currentStatus, setCurrentStatus,
    isGenerating, generationPhase, animatedStep, progressComplete, progressError,
    showProgressOverlay, isSaving, lastSaved, saveError, sermons, onLoadSermon, onBack,
    onGenerate, onSave, onDelete, onOpenPreach, onSectionContentChange,
    onRegenerateSection, onRegenerateSermon, onSendToSection, onConvertToDraft,
    onRequestSectionRefine, onRetoneWholeMessage, onInitialBuild, isRegenerating,
    regenProgressLabel, pendingCoachPrompt, styleSlot,
  } = props;

  // Screen 1 form state
  const [burden, setBurden] = useState("");
  const [scriptureInput, setScriptureInput] = useState("");
  const [recording, setRecording] = useState(false);

  // Sheets
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [sectionPickerOpen, setSectionPickerOpen] = useState(false);

  // Section editor screen
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editorDraft, setEditorDraft] = useState("");

  // Determine current screen
  const screen: Screen = editingSectionId
    ? "section-editor"
    : sermon
    ? "manuscript"
    : "start";

  /* ──────────────────────────────────────────────
   *  SCREEN 1 — START
   * ────────────────────────────────────────────── */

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

  const recentSermons = sermons.slice(0, 5);

  const startScreen = (
    <div className="flex flex-col h-full bg-background">
      {/* Top bar */}
      <header className="h-13 px-3 flex items-center justify-between border-b border-border/30 bg-card/40 backdrop-blur-sm shrink-0">
        <Link
          to="/sermons/getting-started"
          className="w-16 flex items-center gap-1 text-[11px] text-muted-foreground hover:text-accent"
          title="Getting Started guide"
        >
          <Compass className="h-3.5 w-3.5 shrink-0" /> Guide
        </Link>
        <h1 className="text-sm font-semibold text-foreground">Message Builder</h1>
        <div className="w-16 flex justify-end">
          {sermon && (
            <button onClick={onBack} className="text-xs text-muted-foreground px-2 py-1">
              ← New
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        {/* Burden input */}
        <div className="px-4 pt-6">
          <h2 className="text-2xl font-bold mb-1 text-foreground">What's your burden?</h2>
          <p className="text-muted-foreground text-sm mb-4">
            Speak or type what God has put on your heart
          </p>

          <textarea
            value={burden}
            onChange={(e) => setBurden(e.target.value)}
            placeholder="Your burden, topic, or message idea..."
            className="w-full min-h-[120px] p-4 rounded-xl border border-border bg-background text-base resize-none focus:outline-none focus:ring-2 focus:ring-accent/50"
          />

          <input
            value={scriptureInput}
            onChange={(e) => setScriptureInput(e.target.value)}
            placeholder="Scripture (e.g. John 3:16)"
            className="w-full p-4 rounded-xl border border-border bg-background mt-3 text-base focus:outline-none focus:ring-2 focus:ring-accent/50"
          />

          {styleSlot && <div className="mt-3">{styleSlot}</div>}

          <button
            onClick={handleGenerate}
            disabled={isGenerating || !burden.trim()}
            className="w-full mt-4 py-4 rounded-xl bg-accent text-accent-foreground font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-60 transition-opacity"
          >
            {isGenerating ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Zap className="h-5 w-5" />
            )}
            {isGenerating ? "Generating..." : "Generate Message"}
          </button>

          <button
            onClick={handleVoiceBurden}
            className={cn(
              "w-full mt-3 py-3 rounded-xl border border-border flex items-center justify-center gap-2 transition-colors",
              recording ? "bg-destructive/10 text-destructive border-destructive/30" : "text-muted-foreground"
            )}
          >
            <Mic className="h-4 w-4" />
            {recording ? "Listening…" : "Speak Your Burden"}
          </button>
        </div>

        {/* Recent sermons */}
        <div className="px-4 pt-8 pb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground">Recent Messages</h3>
          </div>

          {recentSermons.length === 0 ? (
            <p className="text-xs text-muted-foreground py-3">
              Your saved messages will appear here.
            </p>
          ) : (
            <div className="space-y-2">
              {recentSermons.map((row) => (
                <button
                  key={row.id}
                  onClick={() => onLoadSermon(row)}
                  className="w-full text-left p-3 rounded-xl border border-border/50 bg-card/40 hover:bg-card/70 transition-colors flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {row.title || "Untitled"}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(row.updated_at).toLocaleDateString()}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/10 text-accent capitalize">
                        {row.status || "idea"}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  /* ──────────────────────────────────────────────
   *  GENERATION OVERLAY
   * ────────────────────────────────────────────── */

  const generationOverlay = showProgressOverlay && (
    <div className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-sm flex items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-2xl border border-border/30 bg-card p-6 text-center space-y-5">
        <div className="relative w-16 h-16 mx-auto">
          <div
            className={cn(
              "absolute inset-0 rounded-full",
              progressError ? "bg-destructive/15" : "bg-accent/15",
              !progressComplete && !progressError && "animate-pulse"
            )}
          />
          <div
            className={cn(
              "absolute inset-3 rounded-full flex items-center justify-center",
              progressError ? "bg-destructive/10" : "bg-accent/10"
            )}
          >
            {progressComplete ? (
              <Check className="h-6 w-6 text-accent" />
            ) : (
              <Zap className="h-6 w-6 text-accent" />
            )}
          </div>
        </div>
        <div>
          <p className="text-base font-semibold text-foreground">
            {progressError
              ? "Generation failed"
              : progressComplete
              ? "Message ready"
              : "Building your message..."}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {generationPhase || PROGRESS_LABELS[animatedStep] || "Starting"}
          </p>
        </div>
        <SermonProgress
          currentStep={animatedStep}
          labels={PROGRESS_LABELS}
          complete={progressComplete}
          error={progressError}
        />
      </div>
    </div>
  );

  /* ──────────────────────────────────────────────
   *  SCREEN 2 — MANUSCRIPT
   * ────────────────────────────────────────────── */

  const visibleSections = draftSections.filter(
    (s) => s.visible && !s.suppressed && (s.content || s.contentHtml)
  );

  const manuscriptScreen = sermon && (
    <div className="flex flex-col h-full bg-background">
      {/* Top bar */}
      <header className="h-13 px-3 flex items-center justify-between border-b border-border/30 bg-card/60 backdrop-blur-sm shrink-0">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-lg text-foreground"
          aria-label="Back to start"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1 min-w-0 px-2 flex items-center justify-center gap-2">
          <h1 className="text-sm font-semibold text-foreground truncate">
            {draftTitle || sermon.title || "Untitled Message"}
          </h1>
          <SermonStatusBadge status={currentStatus} onStatusChange={setCurrentStatus} editable />
        </div>
        <button
          onClick={() => setOptionsOpen(true)}
          className="p-2 -mr-2 rounded-lg text-foreground"
          aria-label="More options"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </header>

      {/* Manuscript scroll area — full width, matches notes editor */}
      <div className="flex-1 overflow-y-auto bg-background">
        <article className="pt-6 pb-32" style={{ paddingLeft: 16, paddingRight: 16, maxWidth: "100%" }}>
          {visibleSections.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground text-sm">
              {isGenerating ? "Building your message…" : "Your message will appear here."}
            </div>
          ) : (
            visibleSections.map((section, idx) => (
              <section
                key={section.id}
                className={cn(idx > 0 && "pt-6 mt-6 border-t border-border/30")}
              >
                <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-accent mb-2">
                  {section.label}
                </p>
                {section.contentHtml ? (
                  <div
                    className="text-foreground prose prose-sm max-w-none
                      prose-headings:font-bold prose-headings:text-foreground prose-headings:tracking-tight
                      prose-h1:text-2xl prose-h1:mt-0 prose-h1:mb-3
                      prose-h2:text-xl prose-h2:mt-4 prose-h2:mb-2
                      prose-h3:text-base prose-h3:mt-3 prose-h3:mb-1.5
                      prose-p:my-2 prose-p:leading-relaxed
                      prose-strong:text-foreground prose-em:text-foreground/90
                      prose-hr:border-border/40 prose-hr:my-4"
                    style={{ fontSize: "17px", lineHeight: 1.7 }}
                    dangerouslySetInnerHTML={{ __html: section.contentHtml }}
                  />
                ) : (
                  <div
                    className="text-foreground prose prose-sm max-w-none
                      prose-headings:font-bold prose-headings:text-foreground prose-headings:tracking-tight
                      prose-h1:text-2xl prose-h1:mt-0 prose-h1:mb-3
                      prose-h2:text-xl prose-h2:mt-4 prose-h2:mb-2
                      prose-h3:text-base prose-h3:mt-3 prose-h3:mb-1.5
                      prose-p:my-2 prose-p:leading-relaxed
                      prose-strong:text-foreground prose-em:text-foreground/90
                      prose-hr:border-border/40 prose-hr:my-4"
                    style={{ fontSize: "17px", lineHeight: 1.7 }}
                  >
                    <ReactMarkdown>{section.content}</ReactMarkdown>
                  </div>
                )}
              </section>
            ))
          )}
        </article>
      </div>

      {/* Floating bottom toolbar */}
      <div
        className="fixed left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 bg-card/95 backdrop-blur-sm border border-border rounded-full px-2 py-1.5 shadow-lg"
        style={{ bottom: "calc(80px + env(safe-area-inset-bottom))" }}
      >
        <ToolbarButton
          icon={MessageSquare}
          label="Assistant"
          onClick={() => setAssistantOpen(true)}
        />
        <ToolbarButton
          icon={Edit}
          label="Edit"
          onClick={() => setSectionPickerOpen(true)}
        />
        <ToolbarButton
          icon={Mic}
          label="Preach"
          onClick={onOpenPreach}
        />
        <ToolbarButton
          icon={MoreHorizontal}
          label="More"
          onClick={() => setOptionsOpen(true)}
        />
      </div>
    </div>
  );

  /* ──────────────────────────────────────────────
   *  SCREEN 3 — SECTION EDITOR
   * ────────────────────────────────────────────── */

  useEffect(() => {
    if (!editingSectionId) return;
    const s = draftSections.find((x) => x.id === editingSectionId);
    setEditorDraft(s?.content || "");
  }, [editingSectionId, draftSections]);

  const editingSection = editingSectionId
    ? draftSections.find((s) => s.id === editingSectionId) || null
    : null;

  const sectionEditorScreen = editingSection && (
    <div className="flex flex-col h-full bg-background">
      <header className="h-13 px-3 flex items-center justify-between border-b border-border/30 bg-card/60 backdrop-blur-sm shrink-0">
        <button
          onClick={() => setEditingSectionId(null)}
          className="p-2 -ml-2 rounded-lg text-foreground"
          aria-label="Cancel edit"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">
          {editingSection.label}
        </h1>
        <button
          onClick={() => {
            onSectionContentChange(editingSection.id, editorDraft);
            toast.success(`${editingSection.label} updated`);
            setEditingSectionId(null);
          }}
          className="text-sm font-semibold text-accent px-2 py-1"
        >
          Save
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-24">
        <textarea
          value={editorDraft}
          onChange={(e) => setEditorDraft(e.target.value)}
          className="w-full h-full min-h-[60vh] p-4 rounded-xl border border-border bg-background text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-accent/50"
          style={{ fontSize: "16px", lineHeight: 1.7 }}
        />
      </div>

      <div
        className="border-t border-border/30 bg-card/60 px-4 py-3"
        style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
      >
        <button
          onClick={() => {
            // Save current text first, then open assistant
            onSectionContentChange(editingSection.id, editorDraft);
            setEditingSectionId(null);
            setAssistantOpen(true);
          }}
          className="w-full py-3 rounded-xl bg-accent/10 text-accent font-semibold flex items-center justify-center gap-2"
        >
          <MessageSquare className="h-4 w-4" />
          Ask Assistant
        </button>
      </div>
    </div>
  );

  /* ──────────────────────────────────────────────
   *  RENDER
   * ────────────────────────────────────────────── */

  return (
    <div className="mos-mobile-builder h-[calc(100dvh-9rem)] relative">
      {screen === "section-editor"
        ? sectionEditorScreen
        : screen === "manuscript"
        ? manuscriptScreen
        : startScreen}

      {generationOverlay}

      {/* Assistant bottom sheet */}
      <Sheet open={assistantOpen} onOpenChange={setAssistantOpen}>
        <SheetContent
          side="bottom"
          className="p-0 h-[75vh] rounded-t-2xl flex flex-col border-t border-border"
        >
          <div className="flex flex-col h-full">
            <div className="px-4 pt-3 pb-2 flex items-center justify-between border-b border-border/30 shrink-0">
              <div className="flex-1 flex justify-center">
                <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
              </div>
            </div>
            <div className="px-4 py-2 flex items-center justify-between border-b border-border/30 shrink-0">
              <h2 className="text-sm font-semibold text-foreground">Message Assistant</h2>
              <button
                onClick={() => setAssistantOpen(false)}
                className="p-1.5 rounded-md text-muted-foreground"
                aria-label="Close assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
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
                onRequestSectionRefine={onRequestSectionRefine}
                onRetoneWholeMessage={onRetoneWholeMessage}
                regenProgressLabel={regenProgressLabel}
                pendingAutoPrompt={pendingCoachPrompt}
              />
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Section picker bottom sheet */}
      <Sheet open={sectionPickerOpen} onOpenChange={setSectionPickerOpen}>
        <SheetContent side="bottom" className="p-0 rounded-t-2xl border-t border-border max-h-[75vh] flex flex-col">
          <div className="px-4 pt-3 pb-2 flex justify-center shrink-0">
            <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
          </div>
          <div className="px-4 pb-2 shrink-0">
            <h3 className="text-base font-semibold text-foreground">
              Which section would you like to edit?
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-6">
            {draftSections
              .filter((s) => s.visible && !s.suppressed)
              .map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSectionPickerOpen(false);
                    setEditingSectionId(s.id);
                  }}
                  className="w-full text-left px-3 py-3 rounded-xl hover:bg-muted/40 active:bg-muted/60 flex items-center gap-3"
                >
                  <span className="text-lg">{s.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{s.label}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {(s.content || "").slice(0, 60) || "Empty"}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              ))}
          </div>
        </SheetContent>
      </Sheet>

      {/* Options bottom sheet */}
      <Sheet open={optionsOpen} onOpenChange={setOptionsOpen}>
        <SheetContent side="bottom" className="p-0 rounded-t-2xl border-t border-border">
          <div className="px-4 pt-3 pb-2 flex justify-center">
            <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
          </div>
          <div className="px-3 pb-6 space-y-1">
            <OptionRow
              icon={Save}
              label={isSaving ? "Saving…" : activeSermonId ? "Update Message" : "Save Message"}
              onClick={async () => {
                setOptionsOpen(false);
                await onSave();
              }}
              disabled={isSaving || !sermon}
            />
            {saveError ? (
              <p className="px-3 text-[11px] text-destructive">
                Couldn't save — your changes may not be stored
              </p>
            ) : lastSaved ? (
              <p className="px-3 text-[11px] text-muted-foreground">
                Last saved {lastSaved.toLocaleTimeString()}
              </p>
            ) : null}
            <OptionRow
              icon={Copy}
              label="Copy to Clipboard"
              onClick={() => {
                if (!sermon) return;
                const text = visibleSections
                  .map((s) => `${s.label.toUpperCase()}\n\n${s.content}`)
                  .join("\n\n---\n\n");
                navigator.clipboard.writeText(text);
                toast.success("Message copied");
                setOptionsOpen(false);
              }}
              disabled={!sermon}
            />
            <OptionRow
              icon={Mic}
              label="Open in Preach Mode"
              onClick={() => {
                setOptionsOpen(false);
                onOpenPreach();
              }}
              disabled={!sermon}
            />
            <OptionRow
              icon={Share2}
              label="Share"
              onClick={async () => {
                if (!sermon) return;
                const text = `${draftTitle || sermon.title}\n\n${visibleSections
                  .map((s) => `${s.label}: ${s.content}`)
                  .join("\n\n")}`;
                try {
                  if (navigator.share) {
                    await navigator.share({
                      title: draftTitle || sermon.title || "Message",
                      text,
                    });
                  } else {
                    await navigator.clipboard.writeText(text);
                    toast.success("Copied to clipboard for sharing");
                  }
                } catch {}
                setOptionsOpen(false);
              }}
              disabled={!sermon}
            />
            {onDelete && (
              <OptionRow
                icon={Trash2}
                label="Delete"
                destructive
                onClick={async () => {
                  setOptionsOpen(false);
                  await onDelete();
                }}
                disabled={!sermon}
              />
            )}
            <OptionRow
              icon={X}
              label="Cancel"
              onClick={() => setOptionsOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* ── Subcomponents ── */

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center justify-center px-3 py-1.5 rounded-full text-foreground hover:bg-muted/60 transition-colors min-w-[60px]"
    >
      <Icon className="h-4 w-4" />
      <span className="text-[10px] font-medium mt-0.5">{label}</span>
    </button>
  );
}

function OptionRow({
  icon: Icon,
  label,
  onClick,
  disabled,
  destructive,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void | Promise<void>;
  disabled?: boolean;
  destructive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition-colors",
        "hover:bg-muted/40 active:bg-muted/60",
        "disabled:opacity-40 disabled:cursor-not-allowed",
        destructive ? "text-destructive" : "text-foreground"
      )}
    >
      <Icon className="h-5 w-5" />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}
