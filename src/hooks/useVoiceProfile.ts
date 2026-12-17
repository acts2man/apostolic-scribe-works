import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export interface CategoryConfidence {
  structural: string;
  cadence: string;
  tone: string;
  phrase: string;
  theological: string;
  application: string;
  altar_call: string;
  context_coverage: string;
  overall: string;
}

export interface PreachingMind {
  entry_pattern: any;
  revelation_development: any;
  concept_expansion: any;
  interpretive_habit: any;
  burden_framing: any;
  application_logic: any;
  governing_metaphors: any;
}

export interface VoiceProfile {
  exists: boolean;
  core_identity: any;
  structural_profile: any;
  tone_profile: any;
  cadence_profile: any;
  phrasebook: any;
  theme_map: any;
  emotional_arc: any;
  application_style: any;
  altar_call_profile: any;
  delivery_variation: any;
  context_coverage: any;
  preaching_mind: PreachingMind;
  category_confidence: CategoryConfidence;
  overall_confidence: number;
  confidence_stage: string;
  total_uploads_analyzed: number;
  total_words_analyzed: number;
  upload_guidance: string[];
  analysis_log: any[];
  analysis_mode?: string;
  analysis_warnings?: string[];
  used_fallback_sections?: string[];
}

// Confidence is a depth, not a status. It used to be rendered in raw Tailwind
// palette colours — yellow, amber, blue, green, emerald — which read as a
// traffic light on a warm off-white page: "Strong Confidence" came out bright
// green, as though something had passed a test. Nothing here is pass/fail.
//
// So the label now stays in the page's own ink and the LEVEL carries the signal,
// as a count of filled gold pips out of five. One accent, five depths.
const CONFIDENCE_LABELS: Record<string, { label: string; color: string; level: number }> = {
  insufficient_evidence: { label: "Insufficient Evidence", color: "text-muted-foreground", level: 0 },
  early_pattern:         { label: "Early Pattern",         color: "text-foreground/70",   level: 1 },
  emerging:              { label: "Emerging Confidence",   color: "text-foreground/80",   level: 2 },
  moderate:              { label: "Moderate Confidence",   color: "text-foreground",      level: 3 },
  strong:                { label: "Strong Confidence",     color: "text-foreground",      level: 4 },
  deeply_verified:       { label: "Deeply Verified",       color: "text-foreground",      level: 5 },
};

export const CONFIDENCE_MAX_LEVEL = 5;

export function getConfidenceLabel(stage: string) {
  return CONFIDENCE_LABELS[stage] || CONFIDENCE_LABELS.insufficient_evidence;
}

function unwrapVoiceResponse<T extends { ok?: boolean; error?: string; diagnostics?: any }>(
  data: T | null,
  error: any,
): T {
  // The wrapper's error is a plain { message } object, not an Error. Rethrowing
  // it as-is would make any `instanceof Error` check downstream read false and
  // fall through to a generic message, so it is normalised here.
  if (error) throw error instanceof Error ? error : new Error((error as any)?.message ?? "Voice service request failed");
  if (!data) throw new Error("Voice service returned an empty response");
  if (data.ok === false) {
    console.error("Voice service diagnostics:", data.diagnostics || null);
    throw new Error(data.error || "Voice service request failed");
  }
  return data;
}

function getAnalysisCompletionToast(actionLabel: string, data: Partial<VoiceProfile>) {
  if (data.analysis_warnings?.length) {
    const preservedCount = data.used_fallback_sections?.length || 0;
    if (preservedCount > 0) {
      return {
        type: "info" as const,
        message: `${actionLabel} updated — preserved ${preservedCount} section${preservedCount === 1 ? "" : "s"} while OpenAI cooled down.`,
      };
    }

    return {
      type: "info" as const,
      message: `${actionLabel} updated — some deeper traits will refresh again on your next run.`,
    };
  }

  const stage = data.confidence_stage ? data.confidence_stage.replace(/_/g, " ") : "updated";
  return {
    type: "success" as const,
    message: `${actionLabel} complete — ${stage}`,
  };
}

export function useVoiceProfile() {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<VoiceProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [previewText, setPreviewText] = useState("");
  const [previewProvenance, setPreviewProvenance] = useState<any>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await invokeEdgeFunction("analyze-voice", { action: "get_profile" }, TIMEOUT.GENERATION);
      const data = unwrapVoiceResponse(response.data as any, response.error);
      if (data?.exists) {
        setProfile(data as VoiceProfile);
      } else {
        setProfile(null);
      }
    } catch (e: any) {
      // Without this, a failed load is indistinguishable from "no profile yet"
      // and the user is told to go record messages they have already recorded.
      console.error("Failed to load voice profile:", e);
      setLoadError(displayError(e, "Could not load your voice profile. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) {
      setIsLoading(true);
      return;
    }

    if (!user) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    loadProfile();
  }, [authLoading, user, loadProfile]);

  const analyzeVoice = useCallback(async () => {
    if (!user) return;
    setIsAnalyzing(true);
    try {
      toast.info("Running deep voice analysis — this may take a minute...");
      const response = await invokeEdgeFunction("analyze-voice", { action: "analyze" }, TIMEOUT.LONG_ANALYSIS);

      const data = unwrapVoiceResponse(response.data as any, response.error);

      const nextProfile = { exists: true, ...data } as VoiceProfile;
      setProfile(nextProfile);

      const completionToast = getAnalysisCompletionToast("Analysis", nextProfile);
      toast[completionToast.type](completionToast.message);
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to analyze your voice"));
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  }, [user]);

  const recalibrateFromKB = useCallback(async () => {
    if (!user) return;
    setIsAnalyzing(true);
    try {
      toast.info("Recalibrating voice from your Knowledge Base — this may take a minute...");
      const response = await invokeEdgeFunction("analyze-voice", { action: "recalibrate" }, TIMEOUT.LONG_ANALYSIS);

      const data = unwrapVoiceResponse(response.data as any, response.error);

      const nextProfile = { exists: true, ...data } as VoiceProfile;
      setProfile(nextProfile);

      const completionToast = getAnalysisCompletionToast("Recalibration", nextProfile);
      toast[completionToast.type](completionToast.message);
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to recalibrate voice"));
      return null;
    } finally {
      setIsAnalyzing(false);
    }
  }, [user]);

  const previewVoice = useCallback(async (topic: string) => {
    if (!user) return;
    setIsPreviewing(true);
    setPreviewText("");
    setPreviewProvenance(null);
    try {
      const response = await invokeEdgeFunction("analyze-voice", { action: "preview", topic }, TIMEOUT.GENERATION);

      const data = unwrapVoiceResponse(response.data as any, response.error);

      setPreviewText(data.preview);
      setPreviewProvenance(data.provenance || null);
      return data.preview;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to generate preview"));
      return null;
    } finally {
      setIsPreviewing(false);
    }
  }, [user]);

  const resetProfile = useCallback(async () => {
    setProfile(null);
  }, []);

  return {
    profile,
    isLoading,
    loadError,
    isAnalyzing,
    analyzeVoice,
    recalibrateFromKB,
    previewText,
    previewProvenance,
    isPreviewing,
    previewVoice,
    resetProfile,
    loadProfile,
  };
}
