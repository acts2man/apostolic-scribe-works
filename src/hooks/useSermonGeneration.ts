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

export interface GeneratedSermon {
  // New Troy Johnson architecture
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
  // Legacy compat (for loading old sermons)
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

  // flush remaining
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
  // Strip markdown code fences if present
  let clean = text.trim();
  if (clean.startsWith("```")) {
    clean = clean.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  }
  return JSON.parse(clean);
}

export function useSermonGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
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

      const text = await streamToText(resp);
      const parsed = parseJSON<GeneratedSermon>(text);
      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate sermon");
      throw e;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const quickGenerate = useCallback(async (prompt: string) => {
    setIsGenerating(true);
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

      const text = await streamToText(resp);
      const parsed = parseJSON<GeneratedSermon>(text);
      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate sermon");
      throw e;
    } finally {
      setIsGenerating(false);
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
    sermon,
    setSermon,
    topicIdeas,
    generateSermon,
    quickGenerate,
    enhanceSection,
    generateTopics,
  };
}
