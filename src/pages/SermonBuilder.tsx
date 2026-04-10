import { useState, useEffect } from "react";
import ImprovementDashboard from "@/components/sermon-builder/ImprovementDashboard";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Mic, Sparkles, Zap, ArrowRight, ArrowLeft, Lightbulb, Loader2, Cross } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import SermonProgress from "@/components/sermon-builder/SermonProgress";
import SermonStepInput from "@/components/sermon-builder/SermonStepInput";
import SermonStepSelect from "@/components/sermon-builder/SermonStepSelect";
import SermonOutput from "@/components/sermon-builder/SermonOutput";
import QuickBuildMode from "@/components/sermon-builder/QuickBuildMode";
import MySermonsView from "@/components/sermon-builder/MySermonsView";
import PrepFlowTracker from "@/components/sermon-builder/PrepFlowTracker";
import QuickStartCards from "@/components/sermon-builder/QuickStartCards";
import ContinueMessage from "@/components/sermon-builder/ContinueMessage";
import { useSermonGeneration, type GeneratedSermon, type TopicIdea } from "@/hooks/useSermonGeneration";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { useSubscription } from "@/hooks/useSubscription";
import DoctrineInsightPanel from "@/components/apostolic/DoctrineInsightPanel";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import GenerationLimitPrompt from "@/components/GenerationLimitPrompt";
import AudioRecorder from "@/components/audio/AudioRecorder";

const audienceOptions = [
  { value: "general", label: "General", icon: "👥", description: "Sunday morning crowd — broad, relatable, and applicable." },
  { value: "youth", label: "Youth", icon: "🔥", description: "Younger audience — energetic, direct, and culturally relevant." },
  { value: "new-converts", label: "New Converts", icon: "🌱", description: "New believers — foundational, encouraging, and clear." },
  { value: "leaders", label: "Leaders", icon: "👑", description: "Pastors, elders, and ministry workers — deeper and strategic." },
  { value: "evangelistic", label: "Evangelistic", icon: "📢", description: "Outreach event — compelling call to salvation." },
];

const messageTypeOptions = [
  { value: "sunday-morning", label: "Sunday Morning", icon: "☀️", description: "Full-length message with depth and pastoral warmth." },
  { value: "sunday-night", label: "Sunday Night", icon: "🌙", description: "Deeper, more intimate — teaching or revival-focused." },
  { value: "revival", label: "Revival", icon: "🔥", description: "Fire, urgency, altar-call driven." },
  { value: "youth", label: "Youth Service", icon: "⚡", description: "Direct, energetic, culturally connected." },
  { value: "conference", label: "Conference", icon: "🎤", description: "Broader audience, polished, impactful." },
  { value: "chapel", label: "Chapel", icon: "📖", description: "Shorter, focused, devotional in nature." },
];

const burdenOptions = [
  { value: "identity", label: "Identity", icon: "🪞", description: "Who we are in Christ — purpose and calling." },
  { value: "pursuit", label: "Pursuit of God", icon: "🏃", description: "Seeking, hunger, pressing toward Him." },
  { value: "victory", label: "Victory", icon: "🏆", description: "Overcoming, triumph through faith." },
  { value: "perspective", label: "Perspective", icon: "👁️", description: "Seeing clearly from the sanctuary." },
  { value: "faith", label: "Faith", icon: "🛡️", description: "Trust in God through trials and promises." },
  { value: "holiness", label: "Holiness", icon: "✨", description: "Consecration, separation, holy living." },
  { value: "renewal", label: "Spiritual Renewal", icon: "🌊", description: "Rekindling fire, returning to first love." },
  { value: "evangelism", label: "Evangelism", icon: "📢", description: "Reaching the lost, Acts 2:38 salvation." },
];

const emotionalToneOptions = [
  { value: "encouragement", label: "Encouragement", icon: "💛", description: "Lifting spirits, building hope." },
  { value: "urgency", label: "Urgency", icon: "⏰", description: "Time-sensitive, compelling action." },
  { value: "healing", label: "Healing", icon: "💚", description: "Addressing wounds, grief, brokenness." },
  { value: "awakening", label: "Awakening", icon: "🌅", description: "Stirring from spiritual sleep." },
  { value: "challenge", label: "Challenge", icon: "⚔️", description: "Pushing forward, higher standard." },
  { value: "comfort", label: "Comfort", icon: "🤗", description: "Wrapping arms around the hurting." },
  { value: "conviction", label: "Conviction", icon: "🔨", description: "Holy Ghost conviction, not condemnation." },
];

const STEP_LABELS = ["Start", "Audience", "Message Type", "Burden", "Emotional Tone", "Generate", "Edit"];

const draftModeOptions = [
  { value: "outline", label: "Outline", icon: "📋", description: "Structured sermon outline with sections" },
  { value: "manuscript", label: "Manuscript", icon: "📄", description: "Full written manuscript ready to preach" },
  { value: "section", label: "Section Only", icon: "✂️", description: "Generate only opening, altar, or specific section" },
];

export default function SermonBuilder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const view = searchParams.get("view");
  const queryMode = searchParams.get("mode");
  const startFrom = searchParams.get("start");
  const initialScripture = searchParams.get("scripture");

  const [mode, setMode] = useState<"guided" | "quick">(queryMode === "quick" ? "quick" : "guided");
  const [showDoctrinePanel, setShowDoctrinePanel] = useState(false);
  const [step, setStep] = useState(0);
  const [showQuickStart, setShowQuickStart] = useState(true);
  const [useVoiceProfileToggle, setUseVoiceProfileToggle] = useState(true);
  const [strictVoiceMatch, setStrictVoiceMatch] = useState(false);
  const [draftMode, setDraftMode] = useState<"outline" | "manuscript" | "section">("outline");
  const [sectionTarget, setSectionTarget] = useState("opening");
  const [topicKeyword, setTopicKeyword] = useState("");
  const { profile: voiceProfileData } = useVoiceProfile();
  const [topicDialogOpen, setTopicDialogOpen] = useState(false);
  const [activeSermonId, setActiveSermonId] = useState<string | null>(null);

  const [topic, setTopic] = useState("");
  const [scripture, setScripture] = useState("");
  const [context, setContext] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("");
  const [goal, setGoal] = useState("");
  const [messageType, setMessageType] = useState("");
  const [primaryBurden, setPrimaryBurden] = useState("");
  const [emotionalTone, setEmotionalTone] = useState("");

  const { isGenerating, generationPhase, sermon, setSermon, topicIdeas, generateSermon, quickGenerate, enhanceSection, generateTopics } = useSermonGeneration();
  const { sermons } = useSermons();
  const { canGenerate, plan, isProOrAbove, isMinisterPlus } = useSubscription();
  const lastSermon = sermons.length > 0 ? sermons[0] : null;

  // Sync mode from URL params
  useEffect(() => {
    if (queryMode === "quick") {
      setMode("quick");
    } else if (!view) {
      setMode("guided");
    }
  }, [queryMode, view]);

  // Handle deep-link starts
  useEffect(() => {
    if (startFrom || initialScripture) {
      setShowQuickStart(false);
      if (initialScripture) setScripture(initialScripture);
      if (startFrom === "scripture") {
        // Focus on scripture input
      }
    }
  }, [startFrom, initialScripture]);

  const currentPrepStage = () => {
    if (!sermon && step === 0 && !topic && !scripture) return "idea";
    if (!sermon && step === 0) return "study";
    if (!sermon && step <= 3) return "outline";
    if (sermon) return "develop";
    return "idea";
  };

  const canProceed = () => {
    if (step === 0) return topic.trim().length > 0 || scripture.trim().length > 0;
    if (step === 1) return audience !== "";
    if (step === 2) return messageType !== "";
    if (step === 3) return primaryBurden !== "";
    if (step === 4) return emotionalTone !== "";
    return true;
  };

  const handleGenerate = async () => {
    if (!canGenerate()) return;
    try {
      await generateSermon({ topic, scripture, context, audience, tone: messageType, goal: primaryBurden, useVoice: useVoiceProfileToggle, voiceProfile: useVoiceProfileToggle ? voiceProfileData : undefined, messageType, primaryBurden, emotionalTone, strictVoiceMatch, draftMode, sectionTarget } as any);
    } catch {}
  };

  const handleQuickGenerate = async (prompt: string) => {
    if (!canGenerate()) return;
    try {
      await quickGenerate(prompt);
      // Usage tracked via Stripe subscription
    } catch {}
  };

  const handleBack = () => {
    setSermon(null);
    if (mode === "guided") setStep(3);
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
    setAudience(row.audience || "");
    setTone(row.tone || "");
    setGoal(row.goal || "");
    setSearchParams({});
  };

  const handleQuickStart = (startMode: "burden" | "scripture" | "topic" | "previous") => {
    setShowQuickStart(false);
    setMode("guided");
    setStep(0);
    if (startMode === "previous") {
      setSearchParams({ view: "drafts" });
    }
  };

  // Improvement view
  if (view === "improvement") {
    return (
      <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
        <PrepFlowTracker currentStage="develop" />
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground tracking-tight">Improvement</h1>
          <p className="text-muted-foreground mt-1 leading-relaxed">Track how your voice model is improving over time.</p>
        </div>
        <ImprovementDashboard />
      </div>
    );
  }

  // My Sermons view
  if (view === "drafts") {
    return (
      <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6 animate-fade-in">
        <PrepFlowTracker currentStage="develop" />
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground tracking-tight">My Sermons</h1>
          <p className="text-muted-foreground mt-1 leading-relaxed">Your saved sermon drafts and completed messages.</p>
        </div>
        <MySermonsView onLoadSermon={handleLoadSermon} />
      </div>
    );
  }

  // Sermon output view
  if (sermon) {
    return (
      <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
        <PrepFlowTracker currentStage="develop" />
        <SermonOutput
          sermon={sermon}
          onBack={handleBack}
          onEnhance={enhanceSection}
          useVoice={useVoiceProfileToggle}
          sermonMeta={{ topic, scripture, audience, tone, goal }}
          sermonId={activeSermonId}
        />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      {/* Prep Flow Tracker */}
      <PrepFlowTracker currentStage={currentPrepStage()} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">
            {mode === "guided" ? "Guided Sermon Builder" : "Quick Build"}
          </h1>
          {mode === "guided" && (
            <p className="text-muted-foreground mt-1">
              Step {step + 1} of {STEP_LABELS.length}: {STEP_LABELS[step]}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={showDoctrinePanel ? "default" : "outline"}
            size="sm"
            className={`gap-1.5 ${showDoctrinePanel ? "bg-accent text-accent-foreground" : ""}`}
            onClick={() => setShowDoctrinePanel(!showDoctrinePanel)}
          >
            <Cross className="h-3.5 w-3.5" /> Doctrine
          </Button>
          <Dialog open={topicDialogOpen} onOpenChange={setTopicDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Lightbulb className="h-3.5 w-3.5" /> Message Ideas
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-display">Generate Message Ideas</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter a theme or keyword (e.g., faith, prayer, identity)..."
                    value={topicKeyword}
                    onChange={e => setTopicKeyword(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleTopicGenerate()}
                  />
                  <Button onClick={handleTopicGenerate} disabled={isGenerating} className="bg-accent text-accent-foreground shrink-0">
                    {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  </Button>
                </div>
                {topicIdeas.length > 0 && (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {topicIdeas.map((idea, i) => (
                      <button
                        key={i}
                        onClick={() => handleTopicSelect(idea)}
                        className="w-full text-left p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors space-y-1"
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

          <div className="flex gap-1 bg-muted/50 rounded-lg p-0.5">
            <button
              onClick={() => { setMode("guided"); setStep(0); setSearchParams({}); }}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${mode === "guided" ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Mic className="h-3.5 w-3.5" /> Guided
            </button>
            <button
              onClick={() => { setMode("quick"); setSearchParams({ mode: "quick" }); }}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${mode === "quick" ? "bg-accent text-accent-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Zap className="h-3.5 w-3.5" /> Quick Build
            </button>
          </div>
        </div>
      </div>

      {/* Continue message card */}
      {showQuickStart && lastSermon && lastSermon.status !== "ready" && lastSermon.status !== "archived" && (
        <ContinueMessage sermon={lastSermon} />
      )}

      {/* Quick Start Cards */}
      {showQuickStart && mode === "guided" && step === 0 && !topic && !scripture && (
        <QuickStartCards onStartMode={handleQuickStart} />
      )}

      {/* Audio Recorder */}
      {mode === "guided" && step === 0 && (
        <div className="glass-card p-5">
          <AudioRecorder
            onTurnIntoSermon={async (transcript) => {
              if (!canGenerate()) return;
              try {
                await quickGenerate(`Turn this spoken message idea into a structured sermon:\n\n${transcript}`);
              } catch {}
            }}
            onTranscriptReady={(transcript) => {
              setTopic(transcript.slice(0, 100));
              setContext(transcript);
              setShowQuickStart(false);
            }}
          />
        </div>
      )}

      {mode === "quick" ? (
        <QuickBuildMode onGenerate={handleQuickGenerate} isGenerating={isGenerating} />
      ) : (
        <>
          {showDoctrinePanel && (
            <div className="glass-card p-5 animate-fade-in">
              <DoctrineInsightPanel initialQuery={topic || scripture} compact />
            </div>
          )}

          <SermonProgress currentStep={step} labels={STEP_LABELS} />

          {/* Voice Controls */}
          <div className="glass-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Switch checked={useVoiceProfileToggle} onCheckedChange={setUseVoiceProfileToggle} />
                <span className="text-sm font-medium text-foreground">
                  {useVoiceProfileToggle ? "Using My Voice" : "Generic Mode"}
                </span>
              </div>
              {useVoiceProfileToggle && (
                <span className="text-xs text-accent flex items-center gap-1.5 bg-accent/10 px-2.5 py-1 rounded-full">
                  <Mic className="h-3 w-3" /> {voiceProfileData ? `${voiceProfileData.overall_confidence}% confidence` : "No profile"}
                </span>
              )}
            </div>

            {useVoiceProfileToggle && (
              <div className="flex items-center gap-3 pt-2 border-t border-border/30">
                <div className="flex gap-1 bg-muted/30 rounded-lg p-0.5">
                  <button
                    onClick={() => setStrictVoiceMatch(false)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${!strictVoiceMatch ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Flexible
                  </button>
                  <button
                    onClick={() => setStrictVoiceMatch(true)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${strictVoiceMatch ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Strict Match
                  </button>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {strictVoiceMatch ? "Verified traits only — strongest voice fidelity" : "Uses emerging traits — more creative freedom"}
                </span>
              </div>
            )}

            {/* Draft Mode */}
            <div className="flex items-center gap-3 pt-2 border-t border-border/30">
              <span className="text-xs text-muted-foreground shrink-0">Output:</span>
              <div className="flex gap-1 bg-muted/30 rounded-lg p-0.5">
                {draftModeOptions.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setDraftMode(opt.value as any)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${draftMode === opt.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {opt.icon} {opt.label}
                  </button>
                ))}
              </div>
              {draftMode === "section" && (
                <select
                  value={sectionTarget}
                  onChange={e => setSectionTarget(e.target.value)}
                  className="text-xs bg-muted/30 border border-border rounded px-2 py-1.5 text-foreground"
                >
                  <option value="opening">Opening</option>
                  <option value="context">Context / Story</option>
                  <option value="tension">Tension</option>
                  <option value="revelation">Revelation</option>
                  <option value="anchor">Anchor Statement</option>
                  <option value="application">Application</option>
                  <option value="build">Prophetic Build</option>
                  <option value="altar">Altar Call</option>
                  <option value="transitions">Transitions</option>
                </select>
              )}
            </div>
          </div>

          <div className="glass-card p-6 md:p-8 min-h-[340px] relative overflow-hidden">
            {isGenerating && (
              <div className="absolute inset-0 bg-card/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-4 animate-fade-in">
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 rounded-full bg-accent/20 pulse-soft" />
                  <div className="absolute inset-2 rounded-full bg-accent/10 flex items-center justify-center">
                    <Sparkles className="h-6 w-6 text-accent animate-pulse" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="font-display text-lg font-semibold text-foreground">Preparing your message…</p>
                  <p className="text-sm text-muted-foreground mt-1">{generationPhase || "Studying scripture, structuring points, crafting language"}</p>
                </div>
              </div>
            )}
            {step === 0 && (
              <SermonStepInput
                topic={topic} setTopic={setTopic}
                scripture={scripture} setScripture={setScripture}
                context={context} setContext={setContext}
              />
            )}
            {step === 1 && (
              <SermonStepSelect
                title="Who are you preaching to?"
                subtitle="Select the primary audience for this message."
                options={audienceOptions}
                selected={audience}
                onSelect={setAudience}
              />
            )}
            {step === 2 && (
              <SermonStepSelect
                title="What type of message is this?"
                subtitle="The setting shapes the tone and length."
                options={messageTypeOptions}
                selected={messageType}
                onSelect={setMessageType}
              />
            )}
            {step === 3 && (
              <SermonStepSelect
                title="What's the primary burden?"
                subtitle="The central theme driving this message."
                options={burdenOptions}
                selected={primaryBurden}
                onSelect={setPrimaryBurden}
              />
            )}
            {step === 4 && (
              <SermonStepSelect
                title="What emotional tone should it carry?"
                subtitle="Set the spiritual temperature."
                options={emotionalToneOptions}
                selected={emotionalTone}
                onSelect={setEmotionalTone}
              />
            )}
          </div>

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => setStep(s => s - 1)}
              disabled={step === 0}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            {step < 4 ? (
              <Button
                className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 px-6"
                onClick={() => setStep(s => s + 1)}
                disabled={!canProceed()}
              >
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : !canGenerate() ? (
              <GenerationLimitPrompt remaining={0} />
            ) : (
              <Button
                className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 px-6 shadow-md shadow-accent/20 hover:shadow-lg transition-all"
                onClick={handleGenerate}
                disabled={!canProceed() || isGenerating}
                size="lg"
              >
                {isGenerating ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Building your message…</>
                ) : (
                  <><Sparkles className="h-4 w-4" /> Generate Sermon</>
                )}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
