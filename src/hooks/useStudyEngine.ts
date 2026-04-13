import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export type StudyMode = "verse" | "word" | "passage" | "context" | "chain" | "theme" | "character";
export type OutputStyle = "simple" | "deep" | "teaching" | "preaching" | "devotional";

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

export function useStudyEngine() {
  const { user } = useAuth();
  const [isStudying, setIsStudying] = useState(false);
  const [isDeepening, setIsDeepening] = useState(false);
  const [results, setResults] = useState<StudyResult | null>(null);
  const [deepenResult, setDeepenResult] = useState<DeepenResult | null>(null);
  const [deepeningSection, setDeepeningSection] = useState<string | null>(null);

  const runStudy = useCallback(async (input: string, studyMode: StudyMode, outputStyle: OutputStyle) => {
    setIsStudying(true);
    setResults(null);
    setDeepenResult(null);
    setDeepeningSection(null);
    try {
      const { data, error } = await supabase.functions.invoke("orchestrator", {
        body: { action: "study", source_feature: "study-engine", input, studyMode, outputStyle },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setResults(data.results);
      return data.results;
    } catch (e: any) {
      toast.error(e.message || "Study failed");
      return null;
    } finally {
      setIsStudying(false);
    }
  }, []);

  const deepenSection = useCallback(async (sectionTitle: string, sectionContent: any, outputStyle: OutputStyle = "deep") => {
    setIsDeepening(true);
    setDeepeningSection(sectionTitle);
    setDeepenResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("study-engine", {
        body: { action: "deepen", sectionTitle, sectionContent, outputStyle },
      });
      if (error) throw error;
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

  const saveStudy = useCallback(async (input: string, studyMode: StudyMode, outputStyle: OutputStyle, studyResults: StudyResult) => {
    if (!user) { toast.error("Sign in to save studies"); return null; }
    try {
      const { data, error } = await supabase.from("study_entries" as any).insert({
        user_id: user.id,
        study_mode: studyMode,
        output_style: outputStyle,
        input_text: input,
        title: studyResults.title || "Untitled Study",
        results: studyResults,
        scripture_refs: extractScriptureRefs(studyResults),
      } as any).select().single();
      if (error) throw error;
      toast.success("Study saved");
      return data;
    } catch (e: any) {
      toast.error(e.message || "Failed to save study");
      return null;
    }
  }, [user]);

  const loadResults = useCallback((studyResults: StudyResult) => {
    setResults(studyResults);
    setDeepenResult(null);
    setDeepeningSection(null);
  }, []);

  const clearResults = useCallback(() => {
    setResults(null);
    setDeepenResult(null);
    setDeepeningSection(null);
  }, []);

  return {
    isStudying,
    isDeepening,
    results,
    deepenResult,
    deepeningSection,
    runStudy,
    deepenSection,
    saveStudy,
    loadResults,
    clearResults,
  };
}

function extractScriptureRefs(results: any): string[] {
  const refs: string[] = [];
  if (results.verse_reference) refs.push(results.verse_reference);
  if (results.passage_reference) refs.push(results.passage_reference);
  if (results.reference) refs.push(results.reference);
  if (results.key_references) refs.push(...results.key_references);
  if (results.cross_references) {
    for (const cr of results.cross_references) {
      if (cr.reference) refs.push(cr.reference);
    }
  }
  return [...new Set(refs)];
}
