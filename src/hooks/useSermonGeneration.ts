import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface RevelationMovement {
  heading: string;
  content: string;
}

export interface ApostolicInsight {
  doctrinalConnections: string[];
  emphasisPoints: string[];
  preachingDirection: string;
}

export interface VoiceMatchData {
  overall_score: number;
  voice_match: number;
  spoken_quality: number;
  pacing: number;
  authenticity: number;
  strengths: string[];
  weaknesses: string[];
  non_native_found: string[];
  traits_applied: string[];
  traits_missing: string[];
  passes_run: number;
  profile_confidence: number;
  profile_stage: string;
  verified_phrases_available: number;
  theological_burdens_used: string[];
}

export interface GeneratedSermon {
  scriptureText: string;
  supportingScripture?: string | null;
  title: string;
  titleAlternatives?: string[];
  openingConnection: string;
  context: string;
  tension: string;
  revelation1: RevelationMovement;
  revelation2: RevelationMovement;
  revelation3: RevelationMovement;
  anchorStatement: string;
  anchorSupports?: string[];
  application: string;
  propheticBuild: string;
  altarCall: string;
  apostolicInsight?: ApostolicInsight;
  _voiceMatch?: VoiceMatchData;
  fullText?: string;
  // Legacy compat
  titles?: string[];
  bigIdea?: string;
  hook?: string;
  points?: { title: string; sub: string; scripture: string; supportingScriptures?: string[] }[];
  illustrations?: string[];
  closing?: string;
}

export interface TopicIdea {
  title: string;
  direction: string;
  scripture: string;
}

export interface BurdenAnalysisResult {
  burden_statement: string;
  problem_to_address: string;
  audience_need: string;
  key_truth_to_reveal: string;
  suggested_direction: string;
  tone_of_message: string;
  possible_outcome_for_listener: string;
}

export interface BurdenPreviewResult {
  burden: BurdenAnalysisResult;
  openingPreview?: string;
}

const PHASE_LABELS = [
  "Interpreting burden…",
  "Building structure…",
  "Developing revelation…",
  "Drafting message…",
  "Refining in your voice…",
  "Validating voice alignment…",
  "Formatting final message…",
];

function parseJSON<T>(text: string): T {
  let clean = text.trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  return JSON.parse(clean);
}

export function useSermonGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAnalyzingBurden, setIsAnalyzingBurden] = useState(false);
  const [generationPhase, setGenerationPhase] = useState("");
  const [generationStep, setGenerationStep] = useState(0);
  const [sermon, setSermon] = useState<GeneratedSermon | null>(null);
  const [topicIdeas, setTopicIdeas] = useState<TopicIdea[]>([]);
  const [burdenAnalysis, setBurdenAnalysis] = useState<BurdenPreviewResult | null>(null);

  const startPhaseSimulation = useCallback(() => {
    const durations = [3000, 5000, 5000, 8000, 6000, 4000, 3000];
    let currentStep = 0;
    setGenerationStep(0);
    setGenerationPhase(PHASE_LABELS[0]);

    const advance = () => {
      currentStep++;
      if (currentStep < PHASE_LABELS.length) {
        setGenerationStep(currentStep);
        setGenerationPhase(PHASE_LABELS[currentStep]);
        setTimeout(advance, durations[currentStep] || 4000);
      }
    };
    setTimeout(advance, durations[0]);
  }, []);

  const generateSermon = useCallback(async (params: {
    topic: string;
    scripture: string;
    context: string;
    audience: string;
    tone: string;
    goal: string;
    useVoice: boolean;
    voiceProfile?: any;
    emphasis?: string;
    direction?: string;
    outputType?: string;
    starterTemplate?: any;
  }) => {
    setIsGenerating(true);
    startPhaseSimulation();
    try {
      const { data, error } = await supabase.functions.invoke("orchestrator", {
        body: {
          action: "generate",
          source_feature: "sermon-builder",
          ...params,
          useVoice: true,
        },
      });

      if (error) throw error;
      if (data?.ok === false) throw new Error(data.error || "Generation failed");
      if (data?.error) throw new Error(data.error);

      const parsed = data as GeneratedSermon;
      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate sermon");
      throw e;
    } finally {
      setIsGenerating(false);
      setGenerationPhase("");
      setGenerationStep(0);
    }
  }, [startPhaseSimulation]);

  const quickGenerate = useCallback(async (prompt: string) => {
    setIsGenerating(true);
    startPhaseSimulation();
    try {
      const { data, error } = await supabase.functions.invoke("orchestrator", {
        body: { action: "quick-generate", source_feature: "sermon-builder", prompt, useVoice: true },
      });

      if (error) throw error;
      if (data?.ok === false) throw new Error(data.error || "Generation failed");
      if (data?.error) throw new Error(data.error);

      const parsed = data as GeneratedSermon;
      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate sermon");
      throw e;
    } finally {
      setIsGenerating(false);
      setGenerationPhase("");
      setGenerationStep(0);
    }
  }, [startPhaseSimulation]);

  const simpleGenerate = useCallback(async (params: { scripture?: string; topic?: string; userId: string }) => {
    setIsGenerating(true);
    setGenerationStep(3);
    setGenerationPhase("Quick generating manuscript…");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { data, error } = await supabase.functions.invoke("simple-generate", {
        body: { scripture: params.scripture, topic: params.topic, userId: session?.user?.id },
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Quick generation failed");

      const manuscriptSections = [{
        id: "revelation",
        label: "Revelation",
        icon: "💡",
        content: data.sermon || "",
        contentHtml: "",
        visible: true,
      }];

      const parsed = {
        scriptureText: params.scripture || "",
        title: params.topic || params.scripture || "Quick Generated Message",
        openingConnection: "",
        context: "",
        tension: "",
        revelation1: { heading: "Message", content: data.sermon || "" },
        revelation2: { heading: "", content: "" },
        revelation3: { heading: "", content: "" },
        anchorStatement: "",
        application: "",
        propheticBuild: "",
        altarCall: "",
        fullText: data.sermon || "",
        manuscript: {
          title: params.topic || params.scripture || "Quick Generated Message",
          anchorStatement: "",
          sections: manuscriptSections,
          updated_at: new Date().toISOString(),
        },
      } as GeneratedSermon;
      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to quick generate sermon");
      throw e;
    } finally {
      setIsGenerating(false);
      setGenerationPhase("");
      setGenerationStep(0);
    }
  }, []);

  const analyzeBurden = useCallback(async (params: {
    mainInput: string;
    title?: string;
    scripture?: string;
    audience?: string;
    notes?: string;
    inputTag?: string | null;
    previewOpening?: boolean;
    starterTemplate?: any;
  }): Promise<BurdenPreviewResult | null> => {
    setIsAnalyzingBurden(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-sermon", {
        body: {
          action: "analyze-burden",
          prompt: params.mainInput,
          topic: params.title || params.mainInput,
          scripture: params.scripture || "",
          audience: params.audience || "",
          context: params.notes || "",
          inputTag: params.inputTag || "",
          previewOpening: params.previewOpening || false,
          starterTemplate: params.starterTemplate || undefined,
        },
      });

      if (error) throw error;
      if (data?.ok === false) throw new Error(data.error || "Analysis failed");

      const result: BurdenPreviewResult = {
        burden: data.burden,
        openingPreview: data.openingPreview || undefined,
      };
      setBurdenAnalysis(result);
      return result;
    } catch (e: any) {
      toast.error(e.message || "Failed to analyze burden");
      throw e;
    } finally {
      setIsAnalyzingBurden(false);
    }
  }, []);

  const enhanceSection = useCallback(async (section: string, currentContent: string): Promise<string> => {
    try {
      const { data, error } = await supabase.functions.invoke("generate-sermon", {
        body: { action: "enhance", section, currentContent },
      });
      if (error) throw error;
      if (typeof data === "string") return data.trim();
      return data?.enhanced || currentContent;
    } catch (e: any) {
      toast.error(e.message || "Failed to enhance section");
      throw e;
    }
  }, []);

  const generateTopics = useCallback(async (keyword: string) => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-sermon", {
        body: { action: "generate-topics", prompt: keyword },
      });
      if (error) throw error;
      const parsed = Array.isArray(data) ? data : parseJSON<TopicIdea[]>(typeof data === "string" ? data : JSON.stringify(data));
      setTopicIdeas(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate topics");
      throw e;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  return {
    isGenerating,
    isAnalyzingBurden,
    generationPhase,
    generationStep,
    sermon,
    setSermon,
    topicIdeas,
    burdenAnalysis,
    setBurdenAnalysis,
    generateSermon,
    quickGenerate,
    simpleGenerate,
    analyzeBurden,
    enhanceSection,
    generateTopics,
  };
}
