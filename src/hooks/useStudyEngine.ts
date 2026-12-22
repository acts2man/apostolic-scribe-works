import { useState, useCallback, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { useAuth } from "@/contexts/AuthContext";
import { useJobRunner, JobSection } from "@/hooks/useJobRunner";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import type { EarlierStudy } from "@/hooks/useEarlierStudy";

export type StudyMode = "verse" | "word" | "passage" | "context" | "chain" | "theme" | "character"
  // 2026-12-14: grounded in the database's concordance / cross-references; "guided" is
  // the step-by-step study the person does themselves (it does not run the job pipeline).
  | "word_journey" | "type_shadow" | "guided";
export type OutputStyle = "simple" | "deep" | "teaching" | "preaching" | "devotional";

export type TabName = "commentary" | "greek_hebrew" | "cross_references" | "doctrinal" | "topical_chains";
export type TabStatus = "idle" | "loading" | "loaded" | "error";

export interface StudyResult {
  title: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export interface DeepenResult {
  section_title: string;
  deeper_analysis: string;
  additional_references?: { reference: string; connection: string }[];
  original_language_notes?: { term: string; insight: string }[];
  theological_implications?: string;
  practical_depth?: string;
}

export interface TabState {
  status: TabStatus;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any | null;
  error: string | null;
}

const INITIAL_TAB_STATE: TabState = { status: "idle", data: null, error: null };

const TAB_NAMES: TabName[] = [
  "commentary",
  "greek_hebrew",
  "cross_references",
  "doctrinal",
  "topical_chains",
];

function sectionToTabState(section: JobSection | undefined): TabState {
  if (!section) return { ...INITIAL_TAB_STATE };
  switch (section.status) {
    case "pending":
    case "processing":
      return { status: "loading", data: null, error: null };
    case "completed":
      return { status: "loaded", data: section.content, error: null };
    case "failed":
      return {
        status: "error",
        data: null,
        // Server-written text; rows stored before the worker filtered it can
        // still contain provider internals.
        error: displayError(
          section.error_message ? { message: section.error_message } : null,
          "This part of the study could not be produced. Please try again.",
        ),
      };
    default:
      return { ...INITIAL_TAB_STATE };
  }
}

export function useStudyEngine() {
  const { user } = useAuth();
  const [isStudying, setIsStudying] = useState(false);
  const [isDeepening, setIsDeepening] = useState(false);
  const [deepenResult, setDeepenResult] = useState<DeepenResult | null>(null);
  const [deepeningSection, setDeepeningSection] = useState<string | null>(null);

  const { jobState, submitJob, attachJob, submitErrorRef, resetJob, refreshSections } = useJobRunner();
  // useJobRunner rebuilds refreshSections on every render. Depending on it made the
  // sync effect below run on every render, and since that effect always sets state,
  // the page re-rendered without end while a study ran ("Maximum update depth").
  // Read it through a ref so the effect runs when jobState changes and only then.
  const refreshSectionsRef = useRef(refreshSections);
  refreshSectionsRef.current = refreshSections;

  const [tabStates, setTabStates] = useState<Record<TabName, TabState>>({
    commentary: { ...INITIAL_TAB_STATE },
    greek_hebrew: { ...INITIAL_TAB_STATE },
    cross_references: { ...INITIAL_TAB_STATE },
    doctrinal: { ...INITIAL_TAB_STATE },
    topical_chains: { ...INITIAL_TAB_STATE },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [coreData, setCoreData] = useState<any>(null);
  const [resultTitle, setResultTitle] = useState<string>("");
  const lastInputRef = useRef<{ input: string; studyMode: StudyMode; outputStyle: OutputStyle; focus: string } | null>(null);
  // Tracks the last failure message we surfaced as a toast, so we show it once
  // per distinct error instead of on every effect run (see the sync effect).
  const lastToastErrorRef = useRef<string | null>(null);

  // Sync job sections → tabStates / coreData / title
  useEffect(() => {
    if (!jobState.job_id) return;

    setTabStates((prev) => {
      const next = { ...prev };
      for (const tab of TAB_NAMES) {
        next[tab] = sectionToTabState(jobState.sections[tab]);
      }
      return next;
    });

    const prior = jobState.sections["prior_analysis"];
    if (prior?.status === "completed" && prior.content) {
      setCoreData({ prior_analysis: prior.content });
      if (prior.content.title) {
        setResultTitle(prior.content.title);
      }
    }

    if (jobState.status === "processing" || jobState.status === "pending") {
      setIsStudying(true);
    } else {
      setIsStudying(false);
    }

    if (jobState.status === "failed" && jobState.error) {
      // This effect re-runs on many renders: a failing job settles through
      // several jobState updates (status flip, then a backfill merge), and the
      // effect's dependencies change identity across renders. Firing toast.error
      // unguarded here repaints the same error toast over and over — that rapid
      // restacking is the "flickering error at the bottom" users reported.
      // Surface each distinct failure exactly once, and pin a stable toast id so
      // sonner replaces rather than stacks if anything slips through.
      if (lastToastErrorRef.current !== jobState.error) {
        lastToastErrorRef.current = jobState.error;
        // Comes straight from ai_jobs.error_message. Every stored row is
        // user-facing today, and job-worker now filters new ones — but this is
        // the last display path that trusted that, so it checks too.
        toast.error(
          displayError(
            { message: jobState.error },
            "This study could not be completed. Please try again.",
          ),
          { id: "study-job-error" },
        );
      }
    }

    // Safety net: if the job is completed but any tab section is missing
    // content (e.g. a realtime event was dropped), backfill from the DB.
    if (jobState.status === "completed") {
      const missing = TAB_NAMES.some((tab) => {
        const s = jobState.sections[tab];
        return !s || (s.status === "completed" && !s.content) || s.status === "pending" || s.status === "processing";
      });
      if (missing) {
        void refreshSectionsRef.current();
      }
    }
  }, [jobState]);

  const updateTab = useCallback((tab: TabName, update: Partial<TabState>) => {
    setTabStates((prev) => ({ ...prev, [tab]: { ...prev[tab], ...update } }));
  }, []);

  const clearResults = useCallback(() => {
    setTabStates({
      commentary: { ...INITIAL_TAB_STATE },
      greek_hebrew: { ...INITIAL_TAB_STATE },
      cross_references: { ...INITIAL_TAB_STATE },
      doctrinal: { ...INITIAL_TAB_STATE },
      topical_chains: { ...INITIAL_TAB_STATE },
    });
    setCoreData(null);
    setResultTitle("");
    setDeepenResult(null);
    setDeepeningSection(null);
    lastToastErrorRef.current = null;
    resetJob();
  }, [resetJob]);

  const runStudy = useCallback(
    async (input: string, studyMode: StudyMode, outputStyle: OutputStyle, focus: string = "") => {
      const focusText = (focus ?? "").trim();
      lastInputRef.current = { input, studyMode, outputStyle, focus: focusText };
      // Re-arm the failure toast for this fresh run.
      lastToastErrorRef.current = null;
      setIsStudying(true);

      // Set all tabs to loading immediately for snappy UI
      setTabStates({
        commentary: { status: "loading", data: null, error: null },
        greek_hebrew: { status: "loading", data: null, error: null },
        cross_references: { status: "loading", data: null, error: null },
        doctrinal: { status: "loading", data: null, error: null },
        topical_chains: { status: "loading", data: null, error: null },
      });
      setCoreData(null);
      setResultTitle(`Study: ${input.slice(0, 50)}`);

      try {
        const jobId = await submitJob("study", {
          scripture: input,
          study_mode: studyMode,
          output_style: outputStyle,
          // Optional user steering — the direction to aim the study, kept
          // separate from the subject so the structured pipeline is unaffected.
          focus: focusText,
        });

        if (!jobId) {
          // The dispatcher's own reason (out of credits, plan, nothing entered) when it gave one.
          throw new Error(submitErrorRef.current || "This study could not be started. Please try again.");
        }

        return null;
      } catch (e) {
        // String(e) on a PostgrestError yields "[object Object]"; displayError
        // also blocks the fabricated "Dispatcher error 500" from useJobRunner.
        const message = displayError(e, "This study could not be started. Please try again.");
        toast.error(message);
        setTabStates({
          commentary: { status: "error", data: null, error: message },
          greek_hebrew: { status: "error", data: null, error: message },
          cross_references: { status: "error", data: null, error: message },
          doctrinal: { status: "error", data: null, error: message },
          topical_chains: { status: "error", data: null, error: message },
        });
        setIsStudying(false);
        return null;
      }
    },
    [submitJob],
  );

  /** Open a study that was started earlier and left before it was read or saved. */
  const openEarlierStudy = useCallback(async (job: EarlierStudy) => {
    if (!user) return false;
    lastInputRef.current = { input: job.input, studyMode: job.studyMode, outputStyle: job.outputStyle, focus: job.focus };
    lastToastErrorRef.current = null;
    setResultTitle(`Study: ${job.input.slice(0, 50)}`);
    const ok = await attachJob(job.id, user.id).catch(() => false);
    if (!ok) toast.error("That study could not be opened. Check your connection and try again.", { id: "study-reopen" });
    return ok;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const retryTab = useCallback(
    async (tab: TabName, input: string, studyMode: StudyMode, outputStyle: OutputStyle) => {
      // Retry just resubmits the whole study job — simplest reliable path
      // since each tab depends on the prior_analysis from the same job. Reuse
      // the focus from the original run so the retry keeps the same direction.
      await runStudy(input, studyMode, outputStyle, lastInputRef.current?.focus ?? "");
    },
    [runStudy],
  );

  const deepenSection = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async (sectionTitle: string, sectionContent: any, outputStyle: OutputStyle = "deep") => {
      setIsDeepening(true);
      setDeepeningSection(sectionTitle);
      setDeepenResult(null);
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await invokeEdgeFunction<any>(
          "study-engine",
          { action: "deepen", sectionTitle, sectionContent, outputStyle },
          180_000,
        );
        if (error) throw new Error(error.message);
        if (data?.error) throw new Error(data.error);
        setDeepenResult(data.results);
        return data.results;
      } catch (e) {
        const message = displayError(e, "Could not go deeper on that right now. Please try again.");
        toast.error(message);
        return null;
      } finally {
        setIsDeepening(false);
      }
    },
    [],
  );

  const saveStudy = useCallback(
    async (input: string, studyMode: StudyMode, outputStyle: OutputStyle) => {
      if (!user) {
        toast.error("Sign in to save studies");
        return null;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fullResults: any = {
        title: resultTitle,
        tabs: {
          commentary: tabStates.commentary.data,
          greek_hebrew: tabStates.greek_hebrew.data,
          cross_references: tabStates.cross_references.data,
          doctrinal: tabStates.doctrinal.data,
          topical_chains: tabStates.topical_chains.data,
        },
        prior_analysis: coreData?.prior_analysis,
      };
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await supabase
          .from("study_entries" as any)
          .insert({
            user_id: user.id,
            study_mode: studyMode,
            output_style: outputStyle,
            input_text: input,
            title: resultTitle || "Untitled Study",
            results: fullResults,
            scripture_refs: extractScriptureRefs(fullResults),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } as any)
          .select()
          .single();
        if (error) throw error;
        toast.success("Study saved");
        return data;
      } catch (e) {
        // A failed insert throws a PostgrestError; without this the user would
        // see a row-level security violation, or "[object Object]".
        const message = displayError(e, "Could not save this study. Please try again.");
        toast.error(message);
        return null;
      }
    },
    [user, tabStates, coreData, resultTitle],
  );

  const loadResults = useCallback((studyResults: StudyResult) => {
    const tabs = studyResults?.tabs || {};
    setResultTitle(studyResults?.title || "");
    setCoreData({ prior_analysis: studyResults?.prior_analysis });
    setTabStates({
      commentary: { status: tabs.commentary ? "loaded" : "idle", data: tabs.commentary || null, error: null },
      greek_hebrew: { status: tabs.greek_hebrew ? "loaded" : "idle", data: tabs.greek_hebrew || null, error: null },
      cross_references: { status: tabs.cross_references ? "loaded" : "idle", data: tabs.cross_references || null, error: null },
      doctrinal: { status: tabs.doctrinal ? "loaded" : "idle", data: tabs.doctrinal || null, error: null },
      topical_chains: { status: tabs.topical_chains ? "loaded" : "idle", data: tabs.topical_chains || null, error: null },
    });
    setDeepenResult(null);
    setDeepeningSection(null);
  }, []);

  const hasResults =
    tabStates.commentary.status === "loaded" ||
    tabStates.greek_hebrew.status === "loaded" ||
    tabStates.cross_references.status === "loaded" ||
    tabStates.doctrinal.status === "loaded" ||
    tabStates.topical_chains.status === "loaded";

  return {
    isStudying,
    isDeepening,
    tabStates,
    hasResults,
    resultTitle,
    coreData,
    deepenResult,
    deepeningSection,
    runStudy,
    openEarlierStudy,
    currentJobId: jobState.job_id,
    retryTab,
    deepenSection,
    saveStudy,
    loadResults,
    clearResults,
    refreshSections,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractScriptureRefs(results: any): string[] {
  const refs: string[] = [];
  const tabs = results?.tabs || {};
  const commentary = tabs.commentary;
  if (commentary?.governing_truth) {
    if (commentary?.verse_by_verse) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const v of commentary.verse_by_verse as any[]) {
        if (v.reference) refs.push(v.reference);
      }
    }
  }
  const crossRefs = tabs.cross_references;
  if (crossRefs?.primary_references) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const cr of crossRefs.primary_references as any[]) {
      if (cr.reference) refs.push(cr.reference);
    }
  }
  return [...new Set(refs)];
}
