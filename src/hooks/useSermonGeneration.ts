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

async function streamToText(response: Response): Promise<string> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let result = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") break;
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) result += content;
      } catch {
        buffer = line + "\n" + buffer;
        break;
      }
    }
  }

  for (const raw of buffer.split("\n")) {
    if (!raw.startsWith("data: ")) continue;
    const jsonStr = raw.slice(6).trim();
    if (jsonStr === "[DONE]") continue;
    try {
      const parsed = JSON.parse(jsonStr);
      const content = parsed.choices?.[0]?.delta?.content;
      if (content) result += content;
    } catch {}
  }

  return result;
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
  const [generationPhase, setGenerationPhase] = useState("");
  const [sermon, setSermon] = useState<GeneratedSermon | null>(null);
  const [topicIdeas, setTopicIdeas] = useState<TopicIdea[]>([]);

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
    setGenerationPhase("Studying scripture and building structure…");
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
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Generation failed");
      }

      // Check if response is JSON (multi-pass) or SSE stream (single-pass)
      const contentType = resp.headers.get("content-type") || "";
      let parsed: GeneratedSermon;

      if (contentType.includes("application/json")) {
        // Multi-pass voice-true generation — direct JSON response
        setGenerationPhase("Aligning to your voice and refining…");
        parsed = await resp.json();
      } else {
        // Single-pass streaming
        const text = await streamToText(resp);
        parsed = parseJSON<GeneratedSermon>(text);
      }

      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate sermon");
      throw e;
    } finally {
      setIsGenerating(false);
      setGenerationPhase("");
    }
  }, []);

  const quickGenerate = useCallback(async (prompt: string) => {
    setIsGenerating(true);
    setGenerationPhase("Generating your message…");
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sermon`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: "quick-generate", prompt }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Generation failed");
      }

      const contentType = resp.headers.get("content-type") || "";
      let parsed: GeneratedSermon;

      if (contentType.includes("application/json")) {
        setGenerationPhase("Aligning to your voice…");
        parsed = await resp.json();
      } else {
        const text = await streamToText(resp);
        parsed = parseJSON<GeneratedSermon>(text);
      }

      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate sermon");
      throw e;
    } finally {
      setIsGenerating(false);
      setGenerationPhase("");
    }
  }, []);

  const enhanceSection = useCallback(async (section: string, currentContent: string): Promise<string> => {
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sermon`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: "enhance", section, currentContent }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Enhancement failed");
      }

      const text = await streamToText(resp);
      return text.trim();
    } catch (e: any) {
      toast.error(e.message || "Failed to enhance section");
      throw e;
    }
  }, []);

  const generateTopics = useCallback(async (keyword: string) => {
    setIsGenerating(true);
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sermon`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ action: "generate-topics", prompt: keyword }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Generation failed");
      }

      const text = await streamToText(resp);
      const parsed = parseJSON<TopicIdea[]>(text);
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
    sermon,
    setSermon,
    topicIdeas,
    generateSermon,
    quickGenerate,
    enhanceSection,
    generateTopics,
  };
}
