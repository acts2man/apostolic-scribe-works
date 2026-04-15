import { useState, useEffect, useRef, useCallback } from "react";
import ImprovementDashboard from "@/components/sermon-builder/ImprovementDashboard";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { Sparkles, Lightbulb, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import SermonOutput from "@/components/sermon-builder/SermonOutput";
import MySermonsView from "@/components/sermon-builder/MySermonsView";
import GuidedStartView from "@/components/sermon-builder/GuidedStartView";
import SermonProgress from "@/components/sermon-builder/SermonProgress";
import BuilderModeToggle, { type BuilderMode } from "@/components/sermon-builder/BuilderModeToggle";
import PostGenerationRefinements from "@/components/sermon-builder/PostGenerationRefinements";
import NaturalModeView, { type NaturalModeData, type InputTag } from "@/components/sermon-builder/natural/NaturalModeView";
import BurdenSummaryCard from "@/components/sermon-builder/natural/BurdenSummaryCard";
import AdjustDirectionPanel, { type DirectionAdjustments } from "@/components/sermon-builder/natural/AdjustDirectionPanel";
import StarterTemplateSelector from "@/components/sermon-builder/StarterTemplateSelector";
import { useSermonGeneration, type TopicIdea } from "@/hooks/useSermonGeneration";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { useSubscription } from "@/hooks/useSubscription";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import GenerationLimitPrompt from "@/components/GenerationLimitPrompt";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import type { StarterTemplate } from "@/data/starterTemplates";

const PROGRESS_LABELS = [
  "Burden",
  "Structure",
  "Revelation",
  "Draft",
  "Voice",
  "Validate",
  "Format",
];

// Natural mode flow steps
type NaturalStep = "input" | "burden-summary" | "adjust-direction" | "generating";

export default function SermonBuilder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const view = searchParams.get("view");
  const initialScripture = searchParams.get("scripture");

  // Incoming data from Study Engine or Notes flow
  const fromStudy = (location.state as any)?.fromStudy;
  const fromNotes = (location.state as any)?.fromNotes;

  const [builderMode, setBuilderMode] = useState<BuilderMode>("natural");
  const [topicKeyword, setTopicKeyword] = useState("");
  const { profile: voiceProfileData, isLoading: isVoiceProfileLoading } = useVoiceProfile();
  const [topicDialogOpen, setTopicDialogOpen] = useState(false);
  const [activeSermonId, setActiveSermonId] = useState<string | null>(null);

  // Guided mode state
  const [guidedStep, setGuidedStep] = useState(0);
  const [topic, setTopic] = useState("");
  const [scripture, setScripture] = useState("");
  const [context, setContext] = useState("");

  // Natural mode state
  const [naturalStep, setNaturalStep] = useState<NaturalStep>(fromStudy || fromNotes ? "generating" : "input");
  const [naturalData, setNaturalData] = useState<NaturalModeData | null>(null);
  const [selectedStarterTemplate, setSelectedStarterTemplate] = useState<StarterTemplate | null>(null);
  const isAutoBuilding = !!(fromStudy || fromNotes);

  const {
    isGenerating, isAnalyzingBurden, generationPhase, generationStep,
    sermon, setSermon, topicIdeas, burdenAnalysis, setBurdenAnalysis,
    generateSermon, quickGenerate, analyzeBurden, enhanceSection, generateTopics,
  } = useSermonGeneration();
  const { sermons } = useSermons();
  const { canGenerate } = useSubscription();

  const workspace = useWorkspaceSession({
    sessionType: "sermon_builder",
    workspaceKey: "sermon_builder_current",
    debounceMs: 2000,
  });

  // Restore session on mount
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || workspace.isLoading || !workspace.isRestored || !workspace.session) return;
    if (fromStudy || fromNotes) return; // Don't restore if incoming handoff
    restoredRef.current = true;
    const s = workspace.session;
    const p = s.active_payload as Record<string, any>;
    if (p?.sermon) { setSermon(p.sermon); }
    if (p?.naturalData) { setNaturalData(p.naturalData); }
    if (p?.naturalStep && p.naturalStep !== "generating") { setNaturalStep(p.naturalStep); }
    if (p?.builderMode) { setBuilderMode(p.builderMode); }
    if (p?.burdenAnalysis) { setBurdenAnalysis(p.burdenAnalysis); }
    if (p?.topic) { setTopic(p.topic); }
    if (p?.scripture) { setScripture(p.scripture); }
  }, [workspace.isLoading, workspace.isRestored, workspace.session, fromStudy, fromNotes]);

  // Auto-save when sermon output changes
  useEffect(() => {
    if (!sermon || workspace.isLoading) return;
    workspace.saveSession({
      title: naturalData?.title || topic || "Message Draft",
      active_payload: {
        sermon, naturalData, naturalStep, builderMode,
        burdenAnalysis, topic, scripture,
      },
    });
  }, [sermon]);

  useEffect(() => {
    if (initialScripture) setScripture(initialScripture);
  }, [initialScripture]);

  // Track whether we've already triggered auto-build from study/notes
  const studyTriggered = useRef(false);
  const notesTriggered = useRef(false);

  // Auto-populate from Study Engine handoff — wait for voice profile to finish loading
  useEffect(() => {
    if (!fromStudy || isVoiceProfileLoading || studyTriggered.current) return;
    studyTriggered.current = true;

    const studyBurden = [
      fromStudy.big_picture_summary,
      fromStudy.governing_truth && `Governing Truth: ${fromStudy.governing_truth}`,
      fromStudy.deepest_tension && `Deepest Tension: ${fromStudy.deepest_tension}`,
      fromStudy.god_revealing && `What God Is Revealing: ${fromStudy.god_revealing}`,
      fromStudy.formation_purpose && `Formation Purpose: ${fromStudy.formation_purpose}`,
      fromStudy.formation_goal && `Formation Goal: ${fromStudy.formation_goal}`,
      fromStudy.deeper_insight && `Deeper Insight: ${fromStudy.deeper_insight}`,
      fromStudy.suggested_directions?.length && `\nSuggested Directions:\n${fromStudy.suggested_directions.map((d: any) => `• ${d.direction}: ${d.angle} (${d.key_scripture})`).join("\n")}`,
      fromStudy.user_notes && `\nStudy Notes:\n${fromStudy.user_notes}`,
      fromStudy.user_highlights && `\nHighlighted:\n${fromStudy.user_highlights}`,
    ].filter(Boolean).join("\n\n");

    setBuilderMode("natural");

    const data: NaturalModeData = {
      mainInput: studyBurden,
      title: fromStudy.title || "",
      scripture: fromStudy.scripture || "",
      audience: "",
      notes: "",
      inputTag: "scripture" as InputTag,
    };

    // Skip validation — go straight to burden analysis since we already checked
    setNaturalData(data);
    setNaturalStep("generating");
    analyzeBurden({
      mainInput: data.mainInput,
      title: data.title,
      scripture: data.scripture,
      audience: data.audience,
      notes: data.notes,
      inputTag: data.inputTag,
      starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile || undefined,
    }).then(() => {
      setNaturalStep("burden-summary");
    }).catch(() => {
      setNaturalStep("input");
    });

    window.history.replaceState({}, document.title);
  }, [fromStudy, isVoiceProfileLoading]);

  // Auto-populate from Notes handoff — wait for voice profile to finish loading
  useEffect(() => {
    if (!fromNotes || isVoiceProfileLoading || notesTriggered.current) return;
    notesTriggered.current = true;

    const data: NaturalModeData = {
      mainInput: fromNotes.content || "",
      title: fromNotes.title || "",
      scripture: fromNotes.scripture_refs?.join(", ") || "",
      audience: "",
      notes: "",
      inputTag: "burden" as InputTag,
    };
    setBuilderMode("natural");

    setNaturalData(data);
    setNaturalStep("generating");
    analyzeBurden({
      mainInput: data.mainInput,
      title: data.title,
      scripture: data.scripture,
      audience: data.audience,
      notes: data.notes,
      inputTag: data.inputTag,
      starterTemplate: hasVoiceProfile ? undefined : selectedStarterTemplate?.profile || undefined,
    }).then(() => {
      setNaturalStep("burden-summary");
    }).catch(() => {
      setNaturalStep("input");
    });

    window.history.replaceState({}, document.title);
  }, [fromNotes, isVoiceProfileLoading]);

  const hasVoiceProfile = !!voiceProfileData && voiceProfileData.overall_confidence > 15;
  // New users can proceed with a starter template — no hard block
  const needsStarterTemplate = !isVoiceProfileLoading && !hasVoiceProfile && !selectedStarterTemplate;

  const validatePreGeneration = (): boolean => {
    if (!canGenerate()) {
      toast.error("You've reached your generation limit for this period.");
      return false;
    }
    if (isVoiceProfileLoading) {
      toast("Still loading your voice profile… please wait a moment.");
      return false;
    }
    return true;
  };

  // Get the active template profile to pass to generation
  const getActiveTemplateProfile = () => {
    if (hasVoiceProfile) return undefined; // Use full voice profile instead
    return selectedStarterTemplate?.profile || undefined;
  };

  // ─── Natural Mode Handlers ───

  const handleBuildFromThis = async (data: NaturalModeData) => {
    if (!validatePreGeneration()) return;
    setNaturalData(data);
    setNaturalStep("generating");
    try {
      // Run burden analysis first, then immediately continue to full generation
      await analyzeBurden({
        mainInput: data.mainInput,
        title: data.title,
        scripture: data.scripture,
        audience: data.audience,
        notes: data.notes,
        inputTag: data.inputTag,
        starterTemplate: getActiveTemplateProfile(),
      });
      setNaturalStep("burden-summary");
    } catch {
      setNaturalStep("input");
    }
  };

  const handlePreviewOpening = async (data: NaturalModeData) => {
    if (!validatePreGeneration()) return;
    setNaturalData(data);
    try {
      await analyzeBurden({
        mainInput: data.mainInput,
        title: data.title,
        scripture: data.scripture,
        audience: data.audience,
        notes: data.notes,
        inputTag: data.inputTag,
        previewOpening: true,
        starterTemplate: getActiveTemplateProfile(),
      });
      setNaturalStep("burden-summary");
    } catch {}
  };

  const handleContinueBuilding = async () => {
    if (!validatePreGeneration() || !naturalData) return;
    setNaturalStep("generating");
    try {
      await generateSermon({
        topic: naturalData.title || naturalData.mainInput.slice(0, 100),
        scripture: naturalData.scripture,
        context: `${naturalData.mainInput}${naturalData.notes ? "\n\nNotes: " + naturalData.notes : ""}`,
        audience: naturalData.audience,
        tone: "",
        goal: "",
        useVoice: true,
        voiceProfile: voiceProfileData,
        starterTemplate: getActiveTemplateProfile(),
      });
    } catch {
      setNaturalStep("burden-summary");
    }
  };

  const handleAdjustDirection = () => {
    setNaturalStep("adjust-direction");
  };

  const handleApplyAdjustments = async (adjustments: DirectionAdjustments) => {
    if (!validatePreGeneration() || !naturalData) return;
    setNaturalStep("generating");
    try {
      await generateSermon({
        topic: naturalData.title || naturalData.mainInput.slice(0, 100),
        scripture: naturalData.scripture,
        context: `${naturalData.mainInput}${naturalData.notes ? "\n\nNotes: " + naturalData.notes : ""}`,
        audience: naturalData.audience,
        tone: adjustments.emphasis || "",
        goal: adjustments.direction || "",
        useVoice: true,
        voiceProfile: voiceProfileData,
        emphasis: adjustments.emphasis,
        direction: adjustments.direction,
        outputType: adjustments.outputType,
        starterTemplate: getActiveTemplateProfile(),
      });
    } catch {
      setNaturalStep("adjust-direction");
    }
  };

  // ─── Guided Mode Handlers ───

  const handleQuickGenerate = async (prompt: string) => {
    if (!validatePreGeneration()) return;
    try {
      await quickGenerate(prompt);
    } catch {}
  };

  const handleRefine = async (refinementKey: string) => {
    if (!sermon) return;
    const refinementMap: Record<string, string> = {
      doctrinal: "Increase doctrinal weight. Add more theological depth, scripture cross-references, and doctrinal grounding.",
      prophetic: "Increase prophetic intensity. Sharpen the urgency, add more directness, make the prophetic edge stronger.",
      identity: "Strengthen identity emphasis. Focus more on who the listener is in Christ, identity declarations.",
      conviction: "Strengthen conviction. Make the confrontation sharper, the challenge more direct.",
      restoration: "Soften toward restoration. Add more tenderness, healing language, and hope.",
    };
    const instruction = refinementMap[refinementKey];
    if (!instruction || !sermon.fullText) return;
    try {
      const refined = await enhanceSection("waves", `${instruction}\n\nCurrent sermon:\n${sermon.fullText}`);
      if (refined) {
        setSermon({ ...sermon, fullText: refined });
        toast.success("Message refined");
      }
    } catch {}
  };

  const handleBack = () => {
    setSermon(null);
    setNaturalStep("input");
    setNaturalData(null);
    setBurdenAnalysis(null);
    setGuidedStep(0);
    workspace.clearSession();
  };

  const handleTopicGenerate = async () => {
    if (!topicKeyword.trim()) return;
    await generateTopics(topicKeyword);
  };

  const handleTopicSelect = (idea: TopicIdea) => {
    setTopic(idea.title);
    setScripture(idea.scripture);
    setContext(idea.direction);
    setTopicDialogOpen(false);
  };

  const handleLoadSermon = (row: SermonRow) => {
    setSermon(row.content);
    setActiveSermonId(row.id);
    setTopic(row.topic || "");
    setScripture(row.scripture || "");
    setSearchParams({});
  };

  // ─── Subviews ───

  if (view === "improvement") {
    return (
      <div className="max-w-[1100px] mx-auto space-y-8 animate-fade-in">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">Improvement</h1>
          <p className="text-muted-foreground mt-1 leading-relaxed">Track how your voice model is improving over time.</p>
        </div>
        <ImprovementDashboard />
      </div>
    );
  }

  if (view === "drafts") {
    return (
      <div className="max-w-[1100px] mx-auto space-y-8 animate-fade-in">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">My Sermons</h1>
          <p className="text-muted-foreground mt-1 leading-relaxed">Your saved sermon drafts and completed messages.</p>
        </div>
        <MySermonsView onLoadSermon={handleLoadSermon} />
      </div>
    );
  }

  // Sermon output
  if (sermon) {
    return (
      <div className="max-w-[1200px] mx-auto space-y-8">
        <PostGenerationRefinements onRefine={handleRefine} isRefining={isGenerating} />
        <SermonOutput
          sermon={sermon}
          onBack={handleBack}
          onEnhance={enhanceSection}
          useVoice={true}
          sermonMeta={{ topic: naturalData?.title || topic, scripture: naturalData?.scripture || scripture, audience: naturalData?.audience || "", tone: "", goal: "" }}
          sermonId={activeSermonId}
        />
      </div>
    );
  }

  // Generation progress
  const renderProgress = () => (
    <div className="max-w-[1100px] mx-auto">
      <div className="rounded-2xl border border-border/20 bg-card/60 p-8 md:p-12 max-w-3xl mx-auto animate-fade-in">
        <div className="flex flex-col items-center justify-center gap-6">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 rounded-full bg-accent/15 animate-pulse" />
            <div className="absolute inset-3 rounded-full bg-accent/10 flex items-center justify-center">
              <Sparkles className="h-6 w-6 text-accent" />
            </div>
          </div>
          <div className="text-center space-y-1.5">
            <p className="text-lg font-semibold text-foreground">Preparing your message…</p>
            <p className="text-sm text-muted-foreground">{generationPhase || "Starting generation"}</p>
          </div>
          <div className="w-full max-w-sm">
            <SermonProgress currentStep={generationStep} labels={PROGRESS_LABELS} />
          </div>
        </div>
      </div>
    </div>
  );

  // ─── MAIN RENDER ───

  return (
    <div className="max-w-[1100px] mx-auto">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-8">
        <BuilderModeToggle mode={builderMode} onChange={(m) => {
          setBuilderMode(m);
          // Reset states when switching
          setNaturalStep("input");
          setNaturalData(null);
          setBurdenAnalysis(null);
          setGuidedStep(0);
        }} />
        <Dialog open={topicDialogOpen} onOpenChange={setTopicDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <Lightbulb className="h-3.5 w-3.5" /> Ideas
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Generate Message Ideas</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter a theme or keyword..."
                  value={topicKeyword}
                  onChange={e => setTopicKeyword(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleTopicGenerate()}
                />
                <Button onClick={handleTopicGenerate} disabled={isGenerating} className="shrink-0 bg-accent text-accent-foreground hover:bg-accent/90">
                  {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                </Button>
              </div>
              {topicIdeas.length > 0 && (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {topicIdeas.map((idea, i) => (
                    <button
                      key={i}
                      onClick={() => handleTopicSelect(idea)}
                      className="w-full text-left p-4 rounded-xl border border-border/40 hover:bg-muted/30 hover:border-accent/25 transition-all duration-200 space-y-1.5"
                    >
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
      </div>

      {/* Starter template selector for new users */}
      {needsStarterTemplate && !isAutoBuilding && (
        <div className="mb-8">
          <StarterTemplateSelector
            onSelect={(template) => {
              setSelectedStarterTemplate(template);
              toast.success(`Style set: ${template.label}. You can change this anytime.`);
            }}
            onSkip={() => navigate("/knowledge-base")}
          />
        </div>
      )}

      {/* ═══ NATURAL MODE ═══ */}
      {builderMode === "natural" && (
        <>
          {/* Generating state */}
          {(isGenerating || naturalStep === "generating") && renderProgress()}

          {/* Analyzing burden state */}
          {isAnalyzingBurden && !isGenerating && (
            <div className="max-w-3xl mx-auto animate-fade-in">
              <div className="rounded-2xl border border-border/20 bg-card/60 p-8 text-center space-y-4">
                <div className="relative w-12 h-12 mx-auto">
                  <div className="absolute inset-0 rounded-full bg-accent/15 animate-pulse" />
                  <div className="absolute inset-2 rounded-full bg-accent/10 flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-accent" />
                  </div>
                </div>
                <p className="text-sm font-semibold text-foreground">Interpreting your burden…</p>
                <p className="text-xs text-muted-foreground">Analyzing direction from your voice profile and knowledge base</p>
              </div>
            </div>
          )}

          {/* Input step */}
          {naturalStep === "input" && !isAnalyzingBurden && !isGenerating && (
            <NaturalModeView
              onBuildFromThis={handleBuildFromThis}
              onPreviewOpening={handlePreviewOpening}
              onLoadPrevious={() => setSearchParams({ view: "drafts" })}
              isLoading={isAnalyzingBurden}
              isPreviewLoading={isAnalyzingBurden}
            />
          )}

          {/* Burden summary step */}
          {naturalStep === "burden-summary" && burdenAnalysis && !isGenerating && !isAnalyzingBurden && (
            <BurdenSummaryCard
              burden={burdenAnalysis.burden}
              openingPreview={burdenAnalysis.openingPreview}
              onContinueBuilding={handleContinueBuilding}
              onAdjustDirection={handleAdjustDirection}
              isBuilding={isGenerating}
            />
          )}

          {/* Adjust direction step */}
          {naturalStep === "adjust-direction" && !isGenerating && (
            <AdjustDirectionPanel
              onApply={handleApplyAdjustments}
              onCancel={() => setNaturalStep("burden-summary")}
              isLoading={isGenerating}
            />
          )}
        </>
      )}

      {/* ═══ GUIDED MODE ═══ */}
      {builderMode === "guided" && (
        <>
          {isGenerating && renderProgress()}

          {guidedStep === 0 && !isGenerating && (
            <GuidedStartView
              topic={topic}
              setTopic={setTopic}
              scripture={scripture}
              setScripture={setScripture}
              context={context}
              setContext={setContext}
              onProceed={async () => {
                if (!validatePreGeneration()) return;
                try {
                  await generateSermon({
                    topic, scripture, context,
                    audience: "", tone: "", goal: "",
                    useVoice: true,
                    voiceProfile: voiceProfileData,
                  });
                } catch {}
              }}
              onQuickGenerate={handleQuickGenerate}
              onTranscriptReady={(transcript) => {
                setTopic(transcript.slice(0, 100));
                setContext(transcript);
              }}
              onLoadPrevious={() => setSearchParams({ view: "drafts" })}
              isLoading={isGenerating}
            />
          )}
        </>
      )}
    </div>
  );
}
