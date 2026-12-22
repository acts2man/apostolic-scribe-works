import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { parseSermonIntoSections } from "@/lib/parseSermonSections";
import { emitCreditsChanged, emitOutOfCredits } from "@/lib/creditEvents";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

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
  /** The ai_jobs row this message was built by, when it was built here. */
  jobId?: string;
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

// Recovery window (H3): only reconnect to jobs created within the last 30 minutes,
// so a reload picks up a genuinely in-flight or just-finished job without
// resurrecting ancient ones.
const RECOVERY_WINDOW_MS = 30 * 60 * 1000;

// Derive a clean title. The DB title may be a stored topic blob like
// "Scripture: ... Topic/Burden: ..." — never use that. Prefer:
//   1) first markdown # heading or ALL-CAPS first line of manuscript
//   2) scripture reference
//   3) a sane default
function deriveSermonTitle(text: string, scripture?: string | null): string {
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
}

const DISMISSED_JOB_KEY = "mos-sermon-job-dismissed";
/** The member deleted this build before it was ever saved: do not bring it back on reload. */
export function dismissSermonJob(jobId?: string) {
  if (!jobId) return;
  try { localStorage.setItem(DISMISSED_JOB_KEY, jobId); } catch { /* private mode */ }
}
function dismissedJob(): string | null {
  try { return localStorage.getItem(DISMISSED_JOB_KEY); } catch { return null; }
}

// Build a GeneratedSermon from a finished manuscript string. This is the single
// hydrate path — used by both a live completion and mount-time recovery — so a
// recovered job renders exactly like one that finished in the current tab (same
// shape, same section splitting, no separate code path).
function buildGeneratedSermonFromManuscript(manuscriptText: string, scriptureText: string, jobId?: string): GeneratedSermon {
  const cleanTitle = deriveSermonTitle(manuscriptText, scriptureText);
  const parsedMs = parseSermonIntoSections(manuscriptText);
  const getMs = (id: string) => parsedMs.sections.find((s) => s.id === id)?.content || "";

  const manuscriptSections = parsedMs.sections.length > 0
    ? parsedMs.sections.map((s) => ({
        id: s.id, label: s.label, icon: "💡",
        content: s.content, contentHtml: "", visible: true,
      }))
    : [{ id: "revelation", label: "Revelation", icon: "💡",
         content: manuscriptText, contentHtml: "", visible: true }];

  const revelationText = getMs("revelation") || manuscriptText;
  return {
    scriptureText: scriptureText || "",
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
    // Which build this came from, so a saved message is never recovered a second time.
    jobId,
    manuscript: {
      title: cleanTitle,
      anchorStatement: "",
      sections: manuscriptSections,
      updated_at: new Date().toISOString(),
    },
  } as GeneratedSermon;
}

// Poll sermon_results for a finished manuscript, or reject if the job fails or
// times out. Extracted so mount-time recovery reuses the exact same loop the
// live build uses. Polling is more reliable than realtime here — realtime UPDATE
// events were occasionally missed, leaving the UI hanging until tab switch.
async function pollSermonResult(
  jobId: string,
  opts: { timeoutMs?: number; pollMs?: number } = {},
): Promise<{ full_manuscript: string | null; title: string | null; scripture: string | null; topic: string | null }> {
  const timeoutMs = opts.timeoutMs ?? 5 * 60 * 1000;
  const pollMs = opts.pollMs ?? 3000;
  const startedAt = Date.now();
  return await new Promise((resolve, reject) => {
    const tick = async () => {
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error("Generation timed out"));
        return;
      }
      const { data: row } = await supabase
        .from("sermon_results")
        .select("full_manuscript, title, scripture, topic")
        .eq("job_id", jobId)
        .maybeSingle();
      if (row?.full_manuscript) {
        resolve(row);
        return;
      }
      const { data: job } = await supabase
        .from("ai_jobs")
        .select("status, error_message")
        .eq("id", jobId)
        .maybeSingle();
      if (job?.status === "failed") {
        reject(new Error(job.error_message || "Generation failed. Please try again."));
        return;
      }
      setTimeout(tick, pollMs);
    };
    setTimeout(tick, pollMs);
  });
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
  // The job id this session is actively polling (a live full build, or a resumed
  // recovery). Recovery skips a job that matches this so it never double-hydrates
  // a generation the current tab is already tracking.
  const activeJobIdRef = useRef<string | null>(null);

  const simpleGenerate = useCallback(async (params: { scripture?: string; topic?: string; userId: string; mode?: "refine"; currentSection?: string; studyContext?: Record<string, any> | null; editType?: "retone" | "add" | "weave"; textToWeave?: string; preachingStyle?: string; contextTier?: "quick" | "standard" | "full"; writingComplexity?: "standard" | "high" }) => {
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
        // The explicit Authorization header is dropped on purpose: the wrapper
        // sets the same one, and falls back to the anon key when there is no
        // session rather than sending "Bearer undefined". getSession stays
        // because userId below still needs it.
        const { data, error } = await invokeEdgeFunction<any>(
          "simple-generate",
          {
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
          TIMEOUT.GENERATION,
        );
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
            // How much of this preacher's own messages to put in front of the
            // engine. Omitted = the standard tier, decided server-side.
            context_tier: params.contextTier ?? null,
            // Standard or high writer. Omitted = the saved profile setting, then standard.
            writing_complexity: params.writingComplexity ?? null,
          },
        }),
      });
      if (!dispatchRes.ok) {
        const err = await dispatchRes.json().catch(() => ({}));
        if (dispatchRes.status === 402 && err.code === "out_of_credits") emitOutOfCredits();
        // A plan limit is raised by the ai_jobs trigger and arrives as
        // "Failed to create job: <message>"; show the message itself.
        const msg = typeof err.error === "string" ? err.error.replace(/^Failed to create job:\s*/, "") : "";
        throw new Error(msg || `Dispatcher error ${dispatchRes.status}`);
      }
      const dispatchData = await dispatchRes.json();
      const jobId: string = dispatchData.job_id;
      emitCreditsChanged();
      activeJobIdRef.current = jobId;

      setGenerationPhase("Building your message...");

      const result = await pollSermonResult(jobId);
      const parsed = buildGeneratedSermonFromManuscript(
        result.full_manuscript || "",
        result.scripture || params.scripture || "",
        jobId,
      );
      setSermon(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to generate sermon"));
      throw e;
    } finally {
      activeJobIdRef.current = null;
      if (isRefine) {
        setIsRegenerating(false);
      } else {
        setIsGenerating(false);
        setGenerationPhase("");
        setGenerationStep(0);
      }
    }
  }, []);

  // H3 — reconnect to a recent job on mount. Query the user's most recent sermon
  // job in the recovery window; hydrate a completed one whose result was never
  // picked up, resume polling an in-flight one, or surface a failed/stuck one —
  // rather than leaving the builder blank while a finished manuscript sits
  // orphaned in sermon_results. Only meaningful when the builder is empty (the
  // caller gates on that) and never touches a job this tab is already polling.
  const recoverRecentJob = useCallback(async (userId: string) => {
    if (!userId) return;
    const cutoff = new Date(Date.now() - RECOVERY_WINDOW_MS).toISOString();
    const { data: jobs } = await supabase
      .from("ai_jobs")
      .select("id, status, error_message, created_at")
      .eq("user_id", userId)
      .eq("job_type", "sermon")
      .gte("created_at", cutoff)
      .order("created_at", { ascending: false })
      .limit(1);
    const job = jobs?.[0];
    if (!job) return;
    // Never double-hydrate a job the current tab is already polling.
    if (activeJobIdRef.current === job.id) return;

    if (job.status === "completed") {
      // Already in My Sermons, or deleted from the builder: nothing to recover.
      if (dismissedJob() === job.id) return;
      const { data: kept } = await supabase
        .from("sermons")
        .select("id")
        .eq("user_id", userId)
        .eq("content->>jobId", job.id)
        .limit(1);
      if (kept?.length) return;
      const { data: row } = await supabase
        .from("sermon_results")
        .select("full_manuscript, scripture")
        .eq("job_id", job.id)
        .maybeSingle();
      if (row?.full_manuscript) {
        setSermon(buildGeneratedSermonFromManuscript(row.full_manuscript, row.scripture || "", job.id));
      }
      return;
    }

    if (job.status === "failed") {
      toast.info(displayError(
        job.error_message ? { message: job.error_message } : null,
        "Your last message didn't finish generating. Please try again.",
      ));
      return;
    }

    // pending / processing. If it is already older than the reaper thresholds it
    // is dead — surface it instead of spinning for the full poll timeout. (The
    // dispatcher reaps it authoritatively on the next dispatch.)
    const ageMs = Date.now() - new Date(job.created_at).getTime();
    const stuck = (job.status === "processing" && ageMs > 6 * 60 * 1000) ||
      (job.status === "pending" && ageMs > 3 * 60 * 1000);
    if (stuck) {
      toast.info("Your last message timed out before it finished. Please try again.");
      return;
    }

    // Genuinely in-flight — resume the same poll/hydrate the live build uses.
    activeJobIdRef.current = job.id;
    setIsGenerating(true);
    setGenerationStep(3);
    setGenerationPhase("Reconnecting to your message...");
    try {
      const result = await pollSermonResult(job.id);
      setSermon(buildGeneratedSermonFromManuscript(result.full_manuscript || "", result.scripture || "", job.id));
    } catch (e: any) {
      toast.info(displayError(e, "Your last message didn't finish generating. Please try again."));
    } finally {
      activeJobIdRef.current = null;
      setIsGenerating(false);
      setGenerationPhase("");
      setGenerationStep(0);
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
    contextTier?: "quick" | "standard" | "full";
    writingComplexity?: "standard" | "high";
  }) => {
    return simpleGenerate({
      scripture: params.scripture,
      topic: [params.topic, params.context].filter(Boolean).join("\n\n"),
      userId: "",
      preachingStyle: params.preachingStyle,
      contextTier: params.contextTier,
      writingComplexity: params.writingComplexity,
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
      const { data, error } = await invokeEdgeFunction("generate-sermon", {
          action: "analyze-burden",
          prompt: params.mainInput,
          topic: params.title || params.mainInput,
          scripture: params.scripture || "",
          audience: params.audience || "",
          context: params.notes || "",
          inputTag: params.inputTag || "",
          previewOpening: params.previewOpening || false,
          starterTemplate: params.starterTemplate || undefined,
        }, TIMEOUT.ANALYSIS);

      if (error) throw error;
      if (data?.ok === false) throw new Error(data.error || "Analysis failed");

      const result: BurdenPreviewResult = {
        burden: data.burden,
        openingPreview: data.openingPreview || undefined,
      };
      setBurdenAnalysis(result);
      return result;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to analyze burden"));
      throw e;
    } finally {
      setIsAnalyzingBurden(false);
    }
  }, []);

  const enhanceSection = useCallback(async (section: string, currentContent: string): Promise<string> => {
    try {
      const { data, error } = await invokeEdgeFunction("generate-sermon", { action: "enhance", section, currentContent }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      // generate-sermon replies 200 with { ok:false, error } when it fails, so
      // this has to be checked explicitly. Without it the fallback below hands
      // the user their own text back and calls it an enhancement.
      if ((data as any)?.ok === false) throw new Error((data as any).error || "Enhancement failed");
      if (typeof data === "string") return data.trim();
      return (data as any)?.enhanced || currentContent;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to enhance section"));
      throw e;
    }
  }, []);

  const generateTopics = useCallback(async (keyword: string) => {
    setIsGenerating(true);
    try {
      const { data, error } = await invokeEdgeFunction("generate-sermon", { action: "generate-topics", prompt: keyword }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if ((data as any)?.ok === false) throw new Error((data as any).error || "Topic generation failed");
      const parsed = Array.isArray(data) ? data : parseJSON<TopicIdea[]>(typeof data === "string" ? data : JSON.stringify(data));
      setTopicIdeas(parsed);
      return parsed;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to generate topics"));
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
    recoverRecentJob,
    analyzeBurden,
    enhanceSection,
    generateTopics,
  };
}
