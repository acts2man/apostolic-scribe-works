import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface VoiceProfile {
  confidence: number;
  tones: { name: string; percentage: number }[];
  styleTraits: string[];
  commonThemes: string[];
  favoriteScriptures: string[];
  structurePattern: string;
  signaturePhrases?: string[];
  audienceAddress?: string;
  sentenceRhythm?: string;
  scriptureStyle?: string;
  emotionalArc?: string;
  vocabularyLevel?: string;
  summary: string;
  totalEntries: number;
  totalWords: number;
}

const CACHE_KEY = "voice-profile-cache";
const CACHE_DURATION = 1000 * 60 * 30; // 30 minutes

function getCached(): { profile: VoiceProfile; timestamp: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.timestamp > CACHE_DURATION) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function useVoiceProfile() {
  const { user } = useAuth();
  const cached = getCached();
  const [profile, setProfile] = useState<VoiceProfile | null>(cached?.profile ?? null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previewText, setPreviewText] = useState("");
  const [isPreviewing, setIsPreviewing] = useState(false);

  const analyzeVoice = useCallback(async (force = false) => {
    if (!user) return;
    if (!force && profile) return profile;

    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-voice", {
        body: { action: "analyze" },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const newProfile = data as VoiceProfile;
      setProfile(newProfile);
      localStorage.setItem(CACHE_KEY, JSON.stringify({ profile: newProfile, timestamp: Date.now() }));
      return newProfile;
    } catch (e: any) {
      toast.error(e.message || "Failed to analyze your voice");
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  }, [user, profile]);

  const previewVoice = useCallback(async (topic: string) => {
    if (!user) return;
    setIsPreviewing(true);
    setPreviewText("");
    try {
      const { data, error } = await supabase.functions.invoke("analyze-voice", {
        body: { action: "preview", topic, voiceProfile: profile },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setPreviewText(data.preview);
      return data.preview;
    } catch (e: any) {
      toast.error(e.message || "Failed to generate preview");
      return null;
    } finally {
      setIsPreviewing(false);
    }
  }, [user, profile]);

  const clearCache = useCallback(() => {
    localStorage.removeItem(CACHE_KEY);
    setProfile(null);
  }, []);

  return {
    profile,
    isAnalyzing,
    analyzeVoice,
    previewText,
    isPreviewing,
    previewVoice,
    clearCache,
  };
}
