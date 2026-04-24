import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export type StudyMode = "verse" | "word" | "passage" | "context" | "chain" | "theme" | "character";
export type OutputStyle = "simple" | "deep" | "teaching" | "preaching" | "devotional";

export type TabName = "commentary" | "greek_hebrew" | "cross_references" | "doctrinal" | "topical_chains";
export type TabStatus = "idle" | "loading" | "loaded" | "error";

export interface StudyResult {
  title: string;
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
  data: any | null;
  error: string | null;
}

const INITIAL_TAB_STATE: TabState = { status: "idle", data: null, error: null };

const REMAINING_TABS: TabName[] = ["greek_hebrew", "cross_references", "doctrinal", "topical_chains"];

export function useStudyEngine() {
  const { user } = useAuth();
  const [isStudying, setIsStudying] = useState(false);
  const [isDeepening, setIsDeepening] = useState(false);
  const [deepenResult, setDeepenResult] = useState<DeepenResult | null>(null);
  const [deepeningSection, setDeepeningSection] = useState<string | null>(null);

  // Progressive tab state
  const [tabStates, setTabStates] = useState<Record<TabName, TabState>>({
    commentary: { ...INITIAL_TAB_STATE },
    greek_hebrew: { ...INITIAL_TAB_STATE },
    cross_references: { ...INITIAL_TAB_STATE },
    doctrinal: { ...INITIAL_TAB_STATE },
    topical_chains: { ...INITIAL_TAB_STATE },
  });

  const [coreData, setCoreData] = useState<any>(null);
  const [resultTitle, setResultTitle] = useState<string>("");
  const abortRef = useRef(false);

  const updateTab = useCallback((tab: TabName, update: Partial<TabState>) => {
    setTabStates(prev => ({ ...prev, [tab]: { ...prev[tab], ...update } }));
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
  }, []);

  const runStudy = useCallback(async (input: string, studyMode: StudyMode, outputStyle: OutputStyle) => {
    abortRef.current = false;
    setIsStudying(true);
    clearResults();

    // Set all tabs to loading
    setTabStates({
      commentary: { status: "loading", data: null, error: null },
      greek_hebrew: { status: "loading", data: null, error: null },
      cross_references: { status: "loading", data: null, error: null },
      doctrinal: { status: "loading", data: null, error: null },
      topical_chains: { status: "loading", data: null, error: null },
    });

    try {
      // PHASE 1: Fast reasoning pass (steps 1-6 only) — no tabs generated yet
      const { data, error } = await invokeEdgeFunction<any>(
        "study-engine",
        { action: "study-progressive", input, studyMode, outputStyle },
        180_000,
      );
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      if (abortRef.current) return null;

      // Store core data for tab generation
      const core = {
        prior_analysis: data.prior_analysis,
        sensitivity: data.sensitivity,
        model: data.model,
        benchmarkBlock: data.benchmarkBlock,
        correctionBlock: data.correctionBlock,
      };
      setCoreData(core);
      setResultTitle(data.title || `Study: ${input.slice(0, 50)}`);
      setIsStudying(false); // Phase 1 done — tabs will fill in progressively

      // PHASE 2: Commentary + 4 remaining tabs in PARALLEL
      const commentaryPromise = (async () => {
        try {
          const { data: cmRes, error: cmErr } = await invokeEdgeFunction<any>(
            "study-engine",
            {
              action: "study-commentary",
              input,
              studyMode,
              outputStyle,
              priorAnalysis: core.prior_analysis,
              sensitivityData: core.sensitivity,
              benchmarkData: core.benchmarkBlock,
              correctionData: core.correctionBlock,
              model: core.model,
            },
            180_000,
          );
          if (abortRef.current) return null;
          if (cmErr) throw new Error(cmErr.message);
          if (cmRes?.error) throw new Error(cmRes.error);
          if (cmRes?.commentary?.error) throw new Error(cmRes.commentary.error);
          if (cmRes?.title) setResultTitle(cmRes.title);
          updateTab("commentary", { status: "loaded", data: cmRes.commentary });
          return cmRes.commentary;
        } catch (e: any) {
          if (!abortRef.current) {
            updateTab("commentary", { status: "error", error: e.message || "Failed to generate commentary" });
          }
          return null;
        }
      })();

      const tabPromises = REMAINING_TABS.map(async (tab) => {
        try {
          const { data: tabResult, error: tabError } = await invokeEdgeFunction<any>(
            "study-engine",
            {
              action: "study-tab",
              tab,
              input,
              studyMode,
              outputStyle,
              priorAnalysis: core.prior_analysis,
              sensitivityData: core.sensitivity,
              benchmarkData: core.benchmarkBlock,
              correctionData: core.correctionBlock,
              model: core.model,
            },
            180_000,
          );
          if (abortRef.current) return;
          if (tabError) throw new Error(tabError.message);
          if (tabResult?.error) throw new Error(tabResult.error);
          updateTab(tab, { status: "loaded", data: tabResult.data });
        } catch (e: any) {
          if (!abortRef.current) {
            updateTab(tab, { status: "error", error: e.message || `Failed to generate ${tab}` });
          }
        }
      });

      // Don't await — let commentary + tabs fill in progressively.
      // BUT capture failures so they surface as a toast instead of being swallowed silently.
      Promise.all([commentaryPromise, ...tabPromises]).then((results) => {
        if (abortRef.current) return;
        const allFailed = results.every((r) => r === null || r === undefined);
        if (allFailed) {
          toast.error("Study failed to load. Please try again.");
        }
      }).catch((err) => {
        if (abortRef.current) return;
        console.error("Phase 2 failed:", err);
        toast.error("Study failed to load. Please try again.");
      });

      return null;
    } catch (e: any) {
      toast.error(e.message || "Study failed");
      setTabStates({
        commentary: { status: "error", data: null, error: e.message },
        greek_hebrew: { status: "error", data: null, error: e.message },
        cross_references: { status: "error", data: null, error: e.message },
        doctrinal: { status: "error", data: null, error: e.message },
        topical_chains: { status: "error", data: null, error: e.message },
      });
      setIsStudying(false);
      return null;
    }
  }, [clearResults, updateTab]);

  const retryTab = useCallback(async (tab: TabName, input: string, studyMode: StudyMode, outputStyle: OutputStyle) => {
    if (!coreData) return;
    updateTab(tab, { status: "loading", data: null, error: null });
    try {
      const { data, error } = await invokeEdgeFunction<any>(
        "study-engine",
        {
          action: "study-tab",
          tab,
          input,
          studyMode,
          outputStyle,
          priorAnalysis: coreData.prior_analysis,
          sensitivityData: coreData.sensitivity,
          benchmarkData: coreData.benchmarkBlock,
          correctionData: coreData.correctionBlock,
          model: coreData.model,
        },
        180_000,
      );
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      updateTab(tab, { status: "loaded", data: data.data });
    } catch (e: any) {
      updateTab(tab, { status: "error", error: e.message || `Failed to generate ${tab}` });
    }
  }, [coreData, updateTab]);

  const deepenSection = useCallback(async (sectionTitle: string, sectionContent: any, outputStyle: OutputStyle = "deep") => {
    setIsDeepening(true);
    setDeepeningSection(sectionTitle);
    setDeepenResult(null);
    try {
      const { data, error } = await invokeEdgeFunction<any>(
        "study-engine",
        { action: "deepen", sectionTitle, sectionContent, outputStyle },
        180_000,
      );
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setDeepenResult(data.results);
      return data.results;
    } catch (e: any) {
      toast.error(e.message || "Failed to go deeper");
      return null;
    } finally {
      setIsDeepening(false);
    }
  }, []);

  const saveStudy = useCallback(async (input: string, studyMode: StudyMode, outputStyle: OutputStyle) => {
    if (!user) { toast.error("Sign in to save studies"); return null; }
    // Assemble full results from tab states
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
      const { data, error } = await supabase.from("study_entries" as any).insert({
        user_id: user.id,
        study_mode: studyMode,
        output_style: outputStyle,
        input_text: input,
        title: resultTitle || "Untitled Study",
        results: fullResults,
        scripture_refs: extractScriptureRefs(fullResults),
      } as any).select().single();
      if (error) throw error;
      toast.success("Study saved");
      return data;
    } catch (e: any) {
      toast.error(e.message || "Failed to save study");
      return null;
    }
  }, [user, tabStates, coreData, resultTitle]);

  const loadResults = useCallback((studyResults: StudyResult) => {
    // Load from saved study (legacy format with tabs)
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

  // Computed: are there any results to show?
  const hasResults = tabStates.commentary.status === "loaded" ||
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
    retryTab,
    deepenSection,
    saveStudy,
    loadResults,
    clearResults,
  };
}

function extractScriptureRefs(results: any): string[] {
  const refs: string[] = [];
  const tabs = results?.tabs || {};
  const commentary = tabs.commentary;
  if (commentary?.governing_truth) {
    // Extract refs from verse_by_verse
    if (commentary?.verse_by_verse) {
      for (const v of commentary.verse_by_verse) {
        if (v.reference) refs.push(v.reference);
      }
    }
  }
  const crossRefs = tabs.cross_references;
  if (crossRefs?.primary_references) {
    for (const cr of crossRefs.primary_references) {
      if (cr.reference) refs.push(cr.reference);
    }
  }
  return [...new Set(refs)];
}
