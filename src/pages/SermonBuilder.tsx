import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { PenLine, Lightbulb, Loader2, Save, Monitor, List, Eye, Cross, Mic, ChevronDown, BarChart3, Check, AlertTriangle, MessageSquare, FileText, ScrollText } from "lucide-react";
import WorkspaceModeSwitcher, { type WorkspaceMode } from "@/components/sermon-builder/workspace/WorkspaceModeSwitcher";
import OutlineMode from "@/components/sermon-builder/workspace/OutlineMode";

import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import MySermonsView from "@/components/sermon-builder/MySermonsView";
import ImprovementDashboard from "@/components/sermon-builder/ImprovementDashboard";
import SermonProgress from "@/components/sermon-builder/SermonProgress";
import StarterTemplateSelector from "@/components/sermon-builder/StarterTemplateSelector";
import SermonEditor from "@/components/sermon-builder/editor/SermonEditor";
import PreachingMode from "@/components/sermon-builder/PreachingMode";
import VersionHistory from "@/components/sermon-builder/VersionHistory";
import ComparisonView from "@/components/sermon-builder/ComparisonView";
import WhyThisWasBuiltThisWay from "@/components/sermon-builder/WhyThisWasBuiltThisWay";
import CoachPanel from "@/components/sermon-builder/workspace/CoachPanel";
import DraftCanvas, { initSectionsFromSermon, type DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import { useSermonGeneration, type TopicIdea, type GeneratedSermon } from "@/hooks/useSermonGeneration";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { useSubscription } from "@/hooks/useSubscription";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import { useAuth } from "@/contexts/AuthContext";
import { useCorrectionMemory } from "@/hooks/useCorrectionMemory";
import { supabase } from "@/integrations/supabase/client";
import GenerationLimitPrompt from "@/components/GenerationLimitPrompt";
import type { StarterTemplate } from "@/data/starterTemplates";
import SermonStatusBadge from "@/components/sermon-builder/SermonStatusBadge";

const PROGRESS_LABELS = ["Burden", "Structure", "Revelation", "Draft", "Voice", "Validate", "Format"];

export default function SermonBuilder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const view = searchParams.get("view");
  const initialScripture = searchParams.get("scripture");

  const fromStudy = (location.state as any)?.fromStudy;
  const fromNotes = (location.state as any)?.fromNotes;

  const { profile: voiceProfileData, isLoading: isVoiceProfileLoading } = useVoiceProfile();
  const [selectedStarterTemplate, setSelectedStarterTemplate] = useState<StarterTemplate | null>(null);
  const [activeSermonId, setActiveSermonId] = useState<string | null>(null);

  const {
    isGenerating, generationPhase, generationStep,
    sermon, setSermon, topicIdeas,
    generateSermon, quickGenerate, analyzeBurden, enhanceSection, generateTopics,
  } = useSermonGeneration();
  const { sermons, saveSermon, updateSermon, silentUpdateSermon } = useSermons();
  const { canGenerate } = useSubscription();
  const { user } = useAuth();
  const { submitRevisionComparison } = useCorrectionMemory();

  // Draft canvas state
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSections, setDraftSections] = useState<DraftSection[]>(() => initSectionsFromSermon(null));
  const [anchorStatement, setAnchorStatement] = useState("");

  // Workspace view state
  const [currentStatus, setCurrentStatus] = useState("idea");
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [showPreaching, setShowPreaching] = useState(false);
  const [topicKeyword, setTopicKeyword] = useState("");
  const [topicDialogOpen, setTopicDialogOpen] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>("outline");

  // Read back changes from ManuscriptWorkspace on return
  useEffect(() => {
    const returnFlag = sessionStorage.getItem("manuscript_workspace_return");
    if (returnFlag === "true") {
      sessionStorage.removeItem("manuscript_workspace_return");
      try {
        const raw = sessionStorage.getItem("manuscript_workspace_data");
        if (raw) {
          const data = JSON.parse(raw);
          if (data.title) setDraftTitle(data.title);
          if (data.anchorStatement !== undefined) setAnchorStatement(data.anchorStatement);
          if (data.sections) setDraftSections(data.sections);
        }
      } catch {}
    }
  }, []);

  const workspace = useWorkspaceSession({
    sessionType: "sermon_builder",
    workspaceKey: "sermon_builder_current",
    debounceMs: 2000,
  });

  const hasVoiceProfile = !!voiceProfileData && voiceProfileData.overall_confidence > 15;
  const needsStarterTemplate = !isVoiceProfileLoading && !hasVoiceProfile && !selectedStarterTemplate;
  const isAutoBuilding = !!(fromStudy || fromNotes);

  // Sync sermon → draft canvas (preserve user suppressions)
  useEffect(() => {
    if (!sermon) return;
    setDraftTitle(sermon.title || "");
    setAnchorStatement(sermon.anchorStatement || "");
    // Pass previous sections so suppressed sections stay suppressed on rebuild
    setDraftSections(prev => initSectionsFromSermon(sermon, prev));
  }, [sermon]);

  // Restore session
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || workspace.isLoading || !workspace.isRestored || !workspace.session) return;
    if (fromStudy || fromNotes) return;
    restoredRef.current = true;
    const p = workspace.session.active_payload as Record<string, any>;
    if (p?.sermon) setSermon(p.sermon);
    if (p?.draftTitle) setDraftTitle(p.draftTitle);
    if (p?.draftSections) setDraftSections(p.draftSections);
    if (p?.anchorStatement) setAnchorStatement(p.anchorStatement);
  }, [workspace.isLoading, workspace.isRestored, workspace.session, fromStudy, fromNotes]);

  // Auto-save — include draftSections so reorder/suppress persists
  useEffect(() => {
    if (!sermon || workspace.isLoading) return;
    workspace.saveSession({
      title: draftTitle || "Message Draft",
      active_payload: { sermon, draftTitle, draftSections, anchorStatement },
    });
  }, [sermon, draftTitle, draftSections, anchorStatement]);

  useEffect(() => {
    if (initialScripture) {
      // Could seed the coach with this scripture
    }
  }, [initialScripture]);

  // Study/notes handoff
  const studyTriggered = useRef(false);
  const notesTriggered = useRef(false);

  useEffect(() => {
    if (!fromStudy || isVoiceProfileLoading || studyTriggered.current) return;
    studyTriggered.current = true;

    const studyBurden = [
      fromStudy.big_picture_summary,
      fromStudy.governing_truth && `Governing Truth: ${fromStudy.governing_truth}`,
      fromStudy.deepest_tension && `Deepest Tension: ${fromStudy.deepest_tension}`,
      fromStudy.god_revealing && `What God Is Revealing: ${fromStudy.god_revealing}`,
    ].filter(Boolean).join("\n\n");

    generateSermon({
      topic: fromStudy.title || "",
      scripture: fromStudy.scripture || "",
      context: studyBurden,
      audience: "", tone: "", goal: "",
      useVoice: true,
      voiceProfile: voiceProfileData,
      starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
    }).catch(() => {});

    window.history.replaceState({}, document.title);
  }, [fromStudy, isVoiceProfileLoading]);

  useEffect(() => {
    if (!fromNotes || isVoiceProfileLoading || notesTriggered.current) return;
    notesTriggered.current = true;

    generateSermon({
      topic: fromNotes.title || "",
      scripture: fromNotes.scripture_refs?.join(", ") || "",
      context: fromNotes.content || "",
      audience: "", tone: "", goal: "",
      useVoice: true,
      voiceProfile: voiceProfileData,
      starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
    }).catch(() => {});

    window.history.replaceState({}, document.title);
  }, [fromNotes, isVoiceProfileLoading]);

  // ── Handlers ──

  const handleInitialBuild = useCallback(async (prompt: string) => {
    if (!canGenerate()) {
      toast.error("You've reached your generation limit for this period.");
      return;
    }
    try {
      await generateSermon({
        topic: prompt.slice(0, 100),
        scripture: "",
        context: prompt,
        audience: "", tone: "", goal: "",
        useVoice: true,
        voiceProfile: voiceProfileData,
        starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile,
      });
    } catch {}
  }, [voiceProfileData, hasVoiceProfile, selectedStarterTemplate, canGenerate, generateSermon]);

  const handleRegenerateSection = useCallback(async (section: string, corrections: string[]) => {
    if (!sermon) return;
    setIsRegenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("orchestrator", {
        body: {
          action: "regenerate-section",
          source_feature: "voice-coach",
          sermon, sermon_id: activeSermonId,
          target_section: section, corrections,
          useVoice: true,
          topic: sermon.title, scripture: sermon.scriptureText,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const updated = { ...sermon, ...data, title: sermon.title, scriptureText: sermon.scriptureText };
      setSermon(updated);
      toast.success(`${section} rebuilt with your coaching`);
    } catch (e: any) {
      toast.error(e.message || "Failed to rebuild section");
    } finally {
      setIsRegenerating(false);
    }
  }, [sermon, activeSermonId]);

  const handleRegenerateSermon = useCallback(async (corrections: string[]) => {
    if (!sermon) return;
    setIsRegenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("orchestrator", {
        body: {
          action: "regenerate",
          source_feature: "voice-coach",
          sermon, sermon_id: activeSermonId,
          corrections, useVoice: true,
          topic: sermon.title, scripture: sermon.scriptureText,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const updated = data as GeneratedSermon;
      updated.title = sermon.title || updated.title;
      updated.scriptureText = sermon.scriptureText || updated.scriptureText;
      setSermon(updated);
      toast.success("Message rebuilt with your coaching");
    } catch (e: any) {
      toast.error(e.message || "Failed to rebuild");
    } finally {
      setIsRegenerating(false);
    }
  }, [sermon, activeSermonId]);

  const handleSendToSection = useCallback((sectionId: string, content: string) => {
    setDraftSections(prev =>
      prev.map(s => s.id === sectionId
        ? { ...s, content: s.content ? s.content + "\n\n" + content : content, visible: true, suppressed: false }
        : s
      )
    );
  }, []);

  const handleConvertToDraft = useCallback((sectionMap: Partial<Record<string, string>>) => {
    setDraftSections(prev =>
      prev.map(s => {
        const newContent = sectionMap[s.id];
        if (!newContent) return s;
        return { ...s, content: s.content ? s.content + "\n\n" + newContent : newContent, visible: true, suppressed: false };
      })
    );
  }, []);

  const handleSave = async () => {
    if (!user) { toast.error("Please sign in to save"); return; }
    if (!sermon) return;
    setIsSaving(true);
    try {
      if (activeSermonId) {
        await updateSermon.mutateAsync({ id: activeSermonId, title: draftTitle || sermon.title, content: sermon, status: currentStatus });
      } else {
        const result = await saveSermon.mutateAsync({
          title: draftTitle || sermon.title, topic: draftTitle,
          scripture: sermon.scriptureText, content: sermon, useVoice: true,
        });
        setActiveSermonId((result as any)?.id || null);
      }
      setLastSaved(new Date());
    } finally {
      setIsSaving(false);
    }
  };

  const handleBack = () => {
    setSermon(null);
    setDraftTitle("");
    setDraftSections(initSectionsFromSermon(null));
    setAnchorStatement("");
    setActiveSermonId(null);
    workspace.clearSession();
  };

  const handleLoadSermon = (row: SermonRow) => {
    setSermon(row.content);
    setActiveSermonId(row.id);
    setDraftTitle(row.content?.title || row.topic || "");
    setSearchParams({});
  };

  const handleTopicGenerate = async () => {
    if (!topicKeyword.trim()) return;
    await generateTopics(topicKeyword);
  };

  const handleTopicSelect = (idea: TopicIdea) => {
    setTopicDialogOpen(false);
    handleInitialBuild(`${idea.title} — ${idea.scripture}. ${idea.direction}`);
  };

  // ── Subviews ──

  if (view === "improvement") {
    return (
      <div className="max-w-[1100px] mx-auto space-y-8 animate-fade-in">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">Improvement</h1>
        <ImprovementDashboard />
      </div>
    );
  }

  if (view === "drafts") {
    return (
      <div className="max-w-[1100px] mx-auto space-y-8 animate-fade-in">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">My Sermons</h1>
        <MySermonsView onLoadSermon={handleLoadSermon} />
      </div>
    );
  }

  // Legacy fullscreen preach mode kept for backward compat
  if (showPreaching && sermon) {
    return (
      <PreachingMode
        sermon={sermon}
        onClose={() => setShowPreaching(false)}
        draftSections={draftSections}
        title={draftTitle}
        anchorStatement={anchorStatement}
      />
    );
  }

  // ── MAIN WORKSPACE ──

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col animate-fade-in">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/20 bg-card/30 shrink-0">
        <div className="flex items-center gap-3">
          {sermon && (
            <Button variant="ghost" size="sm" onClick={handleBack} className="text-xs text-muted-foreground">
              ← New
            </Button>
          )}
          <h1 className="text-sm font-semibold text-foreground">Message Builder</h1>
          {sermon && (
            <SermonStatusBadge status={currentStatus} onStatusChange={setCurrentStatus} editable />
          )}
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={topicDialogOpen} onOpenChange={setTopicDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Lightbulb className="h-3.5 w-3.5" /> Ideas
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Generate Message Ideas</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input placeholder="Enter a theme or keyword..." value={topicKeyword} onChange={e => setTopicKeyword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleTopicGenerate()} />
                  <Button onClick={handleTopicGenerate} disabled={isGenerating} className="shrink-0 bg-accent text-accent-foreground hover:bg-accent/90">
                    {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenLine className="h-4 w-4" />}
                  </Button>
                </div>
                {topicIdeas.length > 0 && (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {topicIdeas.map((idea, i) => (
                      <button key={i} onClick={() => handleTopicSelect(idea)} className="w-full text-left p-4 rounded-xl border border-border/40 hover:bg-muted/30 transition-all space-y-1.5">
                        <div className="font-medium text-foreground text-sm">{idea.title}</div>
                        <div className="text-xs text-muted-foreground">{idea.direction}</div>
                        <span className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full">{idea.scripture}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          {sermon && (
            <>
              <WorkspaceModeSwitcher mode={workspaceMode} onChange={(m) => {
                if (m === "preach") {
                  // Only Preach navigates to full-page rich editor
                  const data = { title: draftTitle, anchorStatement, sections: draftSections, mode: "preach" };
                  sessionStorage.setItem("manuscript_workspace_data", JSON.stringify(data));
                  navigate("/manuscript");
                } else {
                  // Outline and Manuscript stay in split view
                  setWorkspaceMode(m);
                }
              }} />
              {lastSaved && (
                <span className="text-[10px] text-muted-foreground">Saved {lastSaved.toLocaleTimeString()}</span>
              )}
              <Button size="sm" onClick={handleSave} disabled={isSaving} className="bg-accent text-accent-foreground hover:bg-accent/90 text-xs gap-1.5">
                {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                {activeSermonId ? "Update" : "Save"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Starter template for new users */}
      {needsStarterTemplate && !isAutoBuilding && !sermon && (
        <div className="p-4 border-b border-border/20">
          <StarterTemplateSelector
            onSelect={(template) => {
              setSelectedStarterTemplate(template);
              toast.success(`Style set: ${template.label}`);
            }}
            onSkip={() => navigate("/knowledge-base")}
          />
        </div>
      )}

      {/* Generation progress overlay */}
      {isGenerating && (
        <div className="absolute inset-0 z-20 bg-background/80 backdrop-blur-sm flex items-center justify-center">
          <div className="rounded-2xl border border-border/20 bg-card/90 p-8 max-w-sm w-full text-center space-y-4">
            <div className="relative w-14 h-14 mx-auto">
              <div className="absolute inset-0 rounded-full bg-accent/15 animate-pulse" />
              <div className="absolute inset-3 rounded-full bg-accent/10 flex items-center justify-center">
                <ScrollText className="h-6 w-6 text-accent" />
              </div>
            </div>
            <p className="text-sm font-semibold text-foreground">Preparing your message…</p>
            <p className="text-xs text-muted-foreground">{generationPhase || "Starting"}</p>
            <SermonProgress currentStep={generationStep} labels={PROGRESS_LABELS} />
          </div>
        </div>
      )}

      {/* ═══ SPLIT-SCREEN WORKSPACE ═══ */}
      <MobileAwareWorkspace
        renderCoach={(onAutoCollapse) => (
          <CoachPanel
            sermon={sermon ?? null}
            sermonId={activeSermonId}
            onRegenerateSection={sermon ? handleRegenerateSection : undefined}
            onRegenerateSermon={sermon ? handleRegenerateSermon : undefined}
            isRegenerating={isRegenerating}
            onSendToSection={handleSendToSection}
            draftSections={draftSections}
            onInitialBuild={handleInitialBuild}
            isGenerating={isGenerating}
            onConvertToDraft={handleConvertToDraft}
            onAutoCollapse={onAutoCollapse}
          />
        )}
        draftPanel={
          workspaceMode === "outline" ? (
            <OutlineMode
              title={draftTitle}
              anchorStatement={anchorStatement}
              sections={draftSections}
              onSectionsChange={setDraftSections}
            />
          ) : (
            <DraftCanvas
              sermon={sermon ?? null}
              title={draftTitle}
              onTitleChange={setDraftTitle}
              sections={draftSections}
              onSectionsChange={setDraftSections}
              anchorStatement={anchorStatement}
              onAnchorChange={setAnchorStatement}
            />
          )
        }
      />
    </div>
  );
}

/* ── Mobile-Aware Workspace ── */

function MobileAwareWorkspace({
  renderCoach,
  draftPanel,
}: {
  renderCoach: (onAutoCollapse: () => void) => React.ReactNode;
  draftPanel: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const [activePanel, setActivePanel] = useState<"coach" | "draft">("draft");

  // Desktop: Voice Assistant starts collapsed; opens on demand.
  const [coachExpanded, setCoachExpanded] = useState(false);
  const coachWrapperRef = useRef<HTMLDivElement>(null);

  const collapseCoach = useCallback(() => setCoachExpanded(false), []);
  const openCoach = useCallback(() => setCoachExpanded(true), []);

  // ESC closes the coach (desktop only)
  useEffect(() => {
    if (!coachExpanded || isMobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") collapseCoach();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [coachExpanded, isMobile, collapseCoach]);

  // Outside click closes the coach (desktop only)
  useEffect(() => {
    if (!coachExpanded || isMobile) return;
    const onClick = (e: MouseEvent) => {
      const el = coachWrapperRef.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) {
        collapseCoach();
      }
    };
    const t = setTimeout(() => document.addEventListener("mousedown", onClick), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onClick);
    };
  }, [coachExpanded, isMobile, collapseCoach]);

  if (isMobile) {
    return (
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Sticky switcher */}
        <div className="flex border-b border-border/15 bg-card/40 shrink-0">
          <button
            onClick={() => setActivePanel("coach")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors",
              activePanel === "coach"
                ? "text-accent border-b-2 border-accent bg-accent/5"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" /> Voice Coach
          </button>
          <button
            onClick={() => setActivePanel("draft")}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors",
              activePanel === "draft"
                ? "text-accent border-b-2 border-accent bg-accent/5"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FileText className="h-3.5 w-3.5" /> Message Notes
          </button>
        </div>
        <div className="flex-1 min-h-0">
          {activePanel === "coach" ? renderCoach(() => setActivePanel("draft")) : draftPanel}
        </div>
      </div>
    );
  }

  // Desktop: draft fills the workspace; coach overlays from the left when expanded.
  return (
    <div className="flex-1 min-h-0 relative">
      <div className="h-full">{draftPanel}</div>

      {/* Backdrop when expanded */}
      <div
        className={cn(
          "absolute inset-0 z-30 bg-background/40 backdrop-blur-[1px] transition-opacity duration-300",
          coachExpanded ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        aria-hidden
      />

      {/* Coach panel — slides in from the left */}
      <div
        ref={coachWrapperRef}
        className={cn(
          "absolute top-0 left-0 z-40 h-full w-full max-w-[560px] p-3 transition-transform duration-300 ease-out",
          coachExpanded ? "translate-x-0" : "-translate-x-[105%]"
        )}
      >
        <div className="h-full shadow-2xl rounded-2xl overflow-hidden">
          {renderCoach(collapseCoach)}
        </div>
      </div>

      {/* Compact launcher pinned to the bottom-left when collapsed */}
      <button
        type="button"
        onClick={openCoach}
        className={cn(
          "absolute left-4 bottom-6 z-20 group flex items-center gap-2.5 rounded-full pl-3 pr-4 py-2.5",
          "bg-primary text-primary-foreground shadow-lg shadow-primary/20 border border-accent/30",
          "hover:bg-primary/90 hover:shadow-accent/20 transition-all duration-300",
          coachExpanded ? "opacity-0 pointer-events-none translate-x-[-8px]" : "opacity-100 animate-fade-in"
        )}
      >
        <span className="h-7 w-7 rounded-full bg-accent/20 flex items-center justify-center">
          <Mic className="h-3.5 w-3.5 text-accent" />
        </span>
        <span className="text-xs font-semibold tracking-tight">Voice Assistant</span>
      </button>
    </div>
  );
}
