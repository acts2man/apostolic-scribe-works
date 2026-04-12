import { useState, useEffect } from "react";
import ImprovementDashboard from "@/components/sermon-builder/ImprovementDashboard";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Sparkles, ArrowLeft, Lightbulb, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SermonOutput from "@/components/sermon-builder/SermonOutput";

import MySermonsView from "@/components/sermon-builder/MySermonsView";
import GuidedStartView from "@/components/sermon-builder/GuidedStartView";
import SermonProgress from "@/components/sermon-builder/SermonProgress";
import { useSermonGeneration, type GeneratedSermon, type TopicIdea } from "@/hooks/useSermonGeneration";
import { useSermons, type SermonRow } from "@/hooks/useSermons";
import { useSubscription } from "@/hooks/useSubscription";
import { useVoiceProfile } from "@/hooks/useVoiceProfile";
import GenerationLimitPrompt from "@/components/GenerationLimitPrompt";

const goalOptions = [
  { value: "conviction", label: "Conviction" },
  { value: "restoration", label: "Restoration" },
  { value: "identity", label: "Identity" },
  { value: "deliverance", label: "Deliverance" },
  { value: "faith-activation", label: "Faith Activation" },
  { value: "spiritual-alignment", label: "Spiritual Alignment" },
  { value: "encouragement", label: "Encouragement" },
  { value: "repentance", label: "Repentance" },
  { value: "holiness", label: "Holiness" },
];

const toneOptions = [
  { value: "revelatory", label: "Revelatory" },
  { value: "doctrinal-build", label: "Doctrinal Build" },
  { value: "exhortation", label: "Exhortation" },
  { value: "prophetic", label: "Prophetic" },
];

const PROGRESS_LABELS = [
  "Burden",
  "Structure",
  "Revelation",
  "Draft",
  "Voice",
  "Validate",
  "Format",
];

export default function SermonBuilder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const view = searchParams.get("view");
  const queryMode = searchParams.get("mode");
  const startFrom = searchParams.get("start");
  const initialScripture = searchParams.get("scripture");

  const [step, setStep] = useState(0);
  const [topicKeyword, setTopicKeyword] = useState("");
  const { profile: voiceProfileData, isLoading: isVoiceProfileLoading } = useVoiceProfile();
  const [topicDialogOpen, setTopicDialogOpen] = useState(false);
  const [activeSermonId, setActiveSermonId] = useState<string | null>(null);

  const [topic, setTopic] = useState("");
  const [scripture, setScripture] = useState("");
  const [context, setContext] = useState("");
  const [tone, setTone] = useState("revelatory");
  const [goal, setGoal] = useState("");

  const { isGenerating, generationPhase, generationStep, sermon, setSermon, topicIdeas, generateSermon, quickGenerate, enhanceSection, generateTopics } = useSermonGeneration();
  const { sermons } = useSermons();
  const { canGenerate } = useSubscription();


  useEffect(() => {
    if (initialScripture) setScripture(initialScripture);
  }, [initialScripture]);

  const hasVoiceProfile = !!voiceProfileData && voiceProfileData.overall_confidence > 15;
  const shouldShowVoiceProfileWarning = !isVoiceProfileLoading && !hasVoiceProfile;

  const handleGenerate = async () => {
    if (!canGenerate()) {
      toast.error("You've reached your generation limit for this period.");
      return;
    }
    if (isVoiceProfileLoading) {
      toast("Still loading your voice profile… please wait a moment.");
      return;
    }
    if (!hasVoiceProfile) {
      toast.error("Upload sermons to your knowledge base first so the system can learn your voice.", {
        action: { label: "Go to Knowledge Base", onClick: () => navigate("/knowledge-base") },
      });
      return;
    }
    try {
      await generateSermon({
        topic,
        scripture,
        context,
        audience: "",
        tone,
        goal,
        useVoice: true,
        voiceProfile: voiceProfileData,
      });
    } catch {}
  };

  const handleQuickGenerate = async (prompt: string) => {
    if (!canGenerate()) {
      toast.error("You've reached your generation limit for this period.");
      return;
    }
    if (isVoiceProfileLoading) {
      toast("Still loading your voice profile… please wait a moment.");
      return;
    }
    if (!hasVoiceProfile) {
      toast.error("Upload sermons to your knowledge base first so the system can learn your voice.", {
        action: { label: "Go to Knowledge Base", onClick: () => navigate("/knowledge-base") },
      });
      return;
    }
    try {
      await quickGenerate(prompt);
    } catch {}
  };

  const handleBack = () => {
    setSermon(null);
    setStep(0);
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
    setGoal(row.goal || "");
    setSearchParams({});
  };

  // Improvement view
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

  // My Sermons view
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

  // Sermon output view
  if (sermon) {
    return (
      <div className="max-w-[1200px] mx-auto space-y-8">
        <SermonOutput
          sermon={sermon}
          onBack={handleBack}
          onEnhance={enhanceSection}
          useVoice={true}
          sermonMeta={{ topic, scripture, audience: "", tone, goal }}
          sermonId={activeSermonId}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto">
      {/* Ideas dialog */}
      <div className="flex items-center justify-end mb-12">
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

      {/* No voice profile warning */}
      {shouldShowVoiceProfileWarning && (
        <div className="mb-8 rounded-2xl border border-accent/30 bg-accent/5 p-6 text-center space-y-3 animate-fade-in">
          <p className="text-sm font-semibold text-foreground">Your preaching profile needs more content</p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Upload sermon transcripts or manuscripts to your knowledge base so the system can learn your voice. 
            Every message is generated in your authentic preaching style — no generic fallbacks.
          </p>
          <Button
            onClick={() => navigate("/knowledge-base")}
            variant="outline"
            size="sm"
            className="gap-2 border-accent/30 text-accent hover:bg-accent/5"
          >
            Upload Sermons
          </Button>
        </div>
      )}

      {/* Step 0 — Start */}

      {step === 0 && isGenerating && (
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
      )}

      {step === 0 && !isGenerating && (
            <GuidedStartView
              topic={topic}
              setTopic={setTopic}
              scripture={scripture}
              setScripture={setScripture}
              context={context}
              setContext={setContext}
              onProceed={() => setStep(1)}
              onQuickGenerate={async (transcript) => {
                if (!canGenerate()) {
                  toast.error("You've reached your generation limit for this period.");
                  return;
                }
                if (isVoiceProfileLoading) {
                  toast("Loading your voice profile…");
                  return;
                }
                if (!hasVoiceProfile) {
                  toast.error("Upload sermons to your knowledge base first so the system can learn your voice.", {
                    action: { label: "Go to Knowledge Base", onClick: () => navigate("/knowledge-base") },
                  });
                  return;
                }
                try {
                  await quickGenerate(`Turn this spoken message idea into a structured sermon:\n\n${transcript}`);
                } catch {}
              }}
              onTranscriptReady={(transcript) => {
                setTopic(transcript.slice(0, 100));
                setContext(transcript);
              }}
              onLoadPrevious={() => setSearchParams({ view: "drafts" })}
              isLoading={isGenerating}
            />
      )}

      {/* Step 1 — Final options + generate */}
      {step === 1 && (
            <div className="space-y-10 animate-fade-in">
              {/* Generation loading overlay */}
              {isGenerating && (
                <div className="rounded-2xl border border-border/20 bg-card/60 p-8 md:p-12 max-w-3xl mx-auto">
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
              )}

              {!isGenerating && (
                <div className="max-w-2xl mx-auto space-y-8">
                  {/* Summary of what we have */}
                  <div className="rounded-2xl border border-border/30 bg-card/50 p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-foreground tracking-tight">Message Setup</h2>
                    
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-foreground">Topic or Title</label>
                      <Input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g., Faith in the Fire" className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
                    </div>
                    
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-foreground">Anchor Scripture <span className="text-muted-foreground font-normal">(optional)</span></label>
                      <Input value={scripture} onChange={e => setScripture(e.target.value)} placeholder="e.g., Daniel 3:16-18" className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-foreground">Burden / Context <span className="text-muted-foreground font-normal">(optional)</span></label>
                      <Textarea value={context} onChange={e => setContext(e.target.value)} placeholder="What's on your heart? Any specific angle or direction..." rows={3} className="transition-shadow focus:shadow-md focus:shadow-accent/10" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Tone</label>
                        <Select value={tone} onValueChange={setTone}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {toneOptions.map(o => (
                              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Goal <span className="text-muted-foreground font-normal">(optional)</span></label>
                        <Select value={goal} onValueChange={setGoal}>
                          <SelectTrigger><SelectValue placeholder="Select goal" /></SelectTrigger>
                          <SelectContent>
                            {goalOptions.map(o => (
                              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Voice indicator */}
                  {hasVoiceProfile && (
                    <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
                      <div className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                      <span>Generating in your voice · {voiceProfileData?.overall_confidence}% confidence</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      onClick={() => setStep(0)}
                      className="gap-1.5 text-muted-foreground hover:text-foreground"
                    >
                      <ArrowLeft className="h-4 w-4" /> Back
                    </Button>

                    {!canGenerate() ? (
                      <GenerationLimitPrompt remaining={0} />
                    ) : (
                      <Button
                        onClick={handleGenerate}
                        disabled={!topic.trim() || isGenerating || isVoiceProfileLoading || !hasVoiceProfile}
                        size="lg"
                        className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm shadow-accent/20"
                      >
                        <Sparkles className="h-4 w-4" /> Generate Sermon
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
      )}
    </div>
  );
}
