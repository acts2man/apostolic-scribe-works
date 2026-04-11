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
  const [generationPhase, setGenerationPhase] = useState("");
  const [generationStep, setGenerationStep] = useState(0);
  const [sermon, setSermon] = useState<GeneratedSermon | null>(null);
  const [topicIdeas, setTopicIdeas] = useState<TopicIdea[]>([]);

  // Simulate phase progression for multi-pass pipeline
  const startPhaseSimulation = useCallback(() => {
    const durations = [3000, 5000, 5000, 8000, 6000, 4000, 3000]; // approximate ms per phase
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
  }) => {
    setIsGenerating(true);
    startPhaseSimulation();
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sermon`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          action: "generate",
          ...params,
          useVoice: true,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Generation failed");
      }

      const parsed: GeneratedSermon = await resp.json();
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
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sermon`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: "quick-generate", prompt, useVoice: true }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Generation failed");
      }

      const parsed: GeneratedSermon = await resp.json();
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
    generationPhase,
    generationStep,
    sermon,
    setSermon,
    topicIdeas,
    generateSermon,
    quickGenerate,
    enhanceSection,
    generateTopics,
  };
}
