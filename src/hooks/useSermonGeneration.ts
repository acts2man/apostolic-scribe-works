import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { parseSermonIntoSections } from "@/lib/parseSermonSections";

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

function parseJSON<T>(text: string): T {
  let clean = text.trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  return JSON.parse(clean);
}

export function useSermonGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isAnalyzingBurden, setIsAnalyzingBurden] = useState(false);
  const [generationPhase, setGenerationPhase] = useState("");
  const [generationStep, setGenerationStep] = useState(0);
  const [sermon, setSermon] = useState<GeneratedSermon | null>(null);
  const [topicIdeas, setTopicIdeas] = useState<TopicIdea[]>([]);
  const [burdenAnalysis, setBurdenAnalysis] = useState<BurdenPreviewResult | null>(null);

  const simpleGenerate = useCallback(async (params: { scripture?: string; topic?: string; userId: string; mode?: "refine"; currentSection?: string; studyContext?: Record<string, any> | null; editType?: "retone" | "add" | "weave"; textToWeave?: string; preachingStyle?: string }) => {
    const isRefine = params.mode === "refine";
    if (isRefine) {
      setIsRegenerating(true);
    } else {
      setIsGenerating(true);
      setGenerationStep(3);
      setGenerationPhase("Preparing your message...");
    }
    try {
      // Refine mode still goes through the legacy synchronous path —
      // it operates on already-generated content, not a full build.
      if (params.mode === "refine") {
        const { data: { session } } = await supabase.auth.getSession();
        const { data, error } = await supabase.functions.invoke("simple-generate", {
          body: {
            scripture: params.scripture,
            topic: params.topic,
            userId: session?.user?.id || params.userId,
            mode: params.mode,
            currentSection: params.currentSection,
            studyContext: params.studyContext ?? undefined,
            editType: params.editType,
            textToWeave: params.textToWeave,
            preachingStyle: params.preachingStyle,
          },
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
          },
        });
        if (error) throw error;
        if (!data?.success) throw new Error(data?.error || "Generation failed");
        return (data.sermon || "") as unknown as GeneratedSermon;
      }

      // Full builds go through the async job system to avoid edge timeouts.
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
      const anonKey =
        (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
        (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ??
        "";

      const dispatchRes = await fetch(`${supabaseUrl}/functions/v1/job-dispatcher`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
          "apikey": anonKey,
        },
        body: JSON.stringify({
          job_type: "sermon",
          input_payload: {
            scripture: params.scripture,
            topic: params.topic,
            study_context: params.studyContext ?? null,
            preaching_style: params.preachingStyle ?? null,
          },
        }),
      });
      if (!dispatchRes.ok) {
        const err = await dispatchRes.json().catch(() => ({}));
        throw new Error(err.error || `Dispatcher error ${dispatchRes.status}`);
      }
      const dispatchData = await dispatchRes.json();
      const jobId: string = dispatchData.job_id;

      setGenerationPhase("Building your message...");

      // Poll sermon_results every 3s for the finished manuscript. Polling is
      // more reliable than realtime for this use case — realtime UPDATE events
      // were occasionally missed, leaving the UI hanging until tab switch.
      const startedAt = Date.now();
      const TIMEOUT_MS = 5 * 60 * 1000;
      const POLL_MS = 3000;

      const result = await new Promise<{
        full_manuscript: string | null;
        title: string | null;
        scripture: string | null;
        topic: string | null;
      }>((resolve, reject) => {
        const tick = async () => {
          if (Date.now() - startedAt > TIMEOUT_MS) {
            reject(new Error("Generation timed out"));
            return;
          }
          // Check for finished manuscript first.
          const { data: row } = await supabase
            .from("sermon_results")
            .select("full_manuscript, title, scripture, topic")
            .eq("job_id", jobId)
            .maybeSingle();
          if (row?.full_manuscript) {
            resolve(row);
            return;
          }
          // Also check whether the job failed so we can surface the error.
          const { data: job } = await supabase
            .from("ai_jobs")
            .select("status, error_message")
            .eq("id", jobId)
            .maybeSingle();
          if (job?.status === "failed") {
            reject(new Error(job.error_message || "Generation failed. Please try again."));
            return;
          }
          setTimeout(tick, POLL_MS);
        };
        // Initial delay before first poll so the row has a chance to land.
        setTimeout(tick, POLL_MS);
      });

      const manuscriptText = result.full_manuscript || "";

      // Derive a clean title. The DB title may be a stored topic blob like
      // "Scripture: ... Topic/Burden: ..." — never use that. Prefer:
      //   1) first markdown # heading or ALL-CAPS first line of manuscript
      //   2) scripture reference
      //   3) a sane default
      const deriveTitle = (text: string, scripture?: string | null): string => {
        const firstLine = (text || "")
          .split("\n")
          .map((l) => l.trim())
          .find((l) => l.length > 0) || "";
        const headingMatch = firstLine.match(/^#{1,6}\s+(.+)$/);
        if (headingMatch) return headingMatch[1].trim();
        if (firstLine && firstLine.length <= 90 && firstLine === firstLine.toUpperCase() && /[A-Z]/.test(firstLine)) {
          return firstLine;
        }
        if (scripture && scripture.trim()) return scripture.trim();
        return "Generated Message";
      };
      const cleanTitle = deriveTitle(manuscriptText, result.scripture || params.scripture);

      const parsedMs = parseSermonIntoSections(manuscriptText);
      const getMs = (id: string) => parsedMs.sections.find(s => s.id === id)?.content || "";

      const manuscriptSections = parsedMs.sections.length > 0
        ? parsedMs.sections.map(s => ({
            id: s.id, label: s.label, icon: "💡",
            content: s.content, contentHtml: "", visible: true,
          }))
        : [{ id: "revelation", label: "Revelation", icon: "💡",
             content: manuscriptText, contentHtml: "", visible: true }];

      const revelationText = getMs("revelation") || manuscriptText;
      const parsed = {
        scriptureText: result.scripture || params.scripture || "",
        title: cleanTitle,
        openingConnection: getMs("opening"),
        context: getMs("context"),
        tension: getMs("tension"),
        revelation1: { heading: "Revelation", content: revelationText },
        revelation2: { heading: "", content: "" },
        revelation3: { heading: "", content: "" },
        anchorStatement: "",
        application: getMs("application"),
        propheticBuild: getMs("propheticBuild"),
        altarCall: getMs("altarCall"),
        fullText: manuscriptText,
        manuscript: {
          title: cleanTitle,
          anchorStatement: "",
          sections: manuscriptSections,
          updated_at: new Date().toISOString(),
        },
      } as GeneratedSermon;
      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate sermon");
      throw e;
    } finally {
      if (isRefine) {
        setIsRegenerating(false);
      } else {
        setIsGenerating(false);
        setGenerationPhase("");
        setGenerationStep(0);
      }
    }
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
    preachingStyle?: string;
  }) => {
    return simpleGenerate({
      scripture: params.scripture,
      topic: [params.topic, params.context].filter(Boolean).join("\n\n"),
      userId: "",
      preachingStyle: params.preachingStyle,
    });
  }, [simpleGenerate]);

  const quickGenerate = useCallback(async (prompt: string) => {
    return simpleGenerate({ scripture: "", topic: prompt, userId: "" });
  }, [simpleGenerate]);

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
    isRegenerating,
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
