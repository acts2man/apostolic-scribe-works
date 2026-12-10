import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { StudyNote } from "./useStudyNotes";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export interface NoteInterpretation {
  core_burden: string;
  key_themes: string[];
  repeated_ideas: string[];
  message_direction: string;
  tone_detected: string;
  scripture_anchors: string[];
  summary: string;
  adjustment?: string;
}

export interface MessageStructure {
  title_options: string[];
  thesis: string;
  message_flow: string[];
  sections: { heading: string; focus: string; key_scripture: string | null; notes_connection: string }[];
  opening_angle: string;
  closing_direction: string;
}

export interface BuiltMessage {
  title: string;
  type: string;
  content: string;
  scripture_refs: string[];
}

export type BuildType = "outline" | "opening" | "skeleton" | "full";
export type BuildMode = "raw" | "refined";

export function useNotesToMessage() {
  const [step, setStep] = useState<"idle" | "interpreting" | "interpreted" | "structuring" | "structured" | "building" | "built">("idle");
  const [interpretation, setInterpretation] = useState<NoteInterpretation | null>(null);
  const [structure, setStructure] = useState<MessageStructure | null>(null);
  const [builtMessage, setBuiltMessage] = useState<BuiltMessage | null>(null);
  const [mode, setMode] = useState<BuildMode>("refined");

  const interpret = useCallback(async (notes: StudyNote[], scripture?: string) => {
    setStep("interpreting");
    setInterpretation(null);
    setStructure(null);
    setBuiltMessage(null);
    try {
      const userNotes = notes.filter(n => n.note_type === "note");
      const highlights = notes.filter(n => n.note_type === "highlight");

      const { data, error } = await invokeEdgeFunction("orchestrator", { action: "interpret", source_feature: "notes-to-message", notes: userNotes, highlights, scripture }, TIMEOUT.GENERATION);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setInterpretation(data.results);
      setStep("interpreted");
      return data.results;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to interpret notes"));
      setStep("idle");
      return null;
    }
  }, []);

  const generateStructure = useCallback(async (direction: NoteInterpretation, adjustment?: string) => {
    setStep("structuring");
    setStructure(null);
    setBuiltMessage(null);
    try {
      const adjustedDirection = adjustment ? { ...direction, adjustment } : direction;
      const { data, error } = await invokeEdgeFunction("orchestrator", { action: "structure", source_feature: "notes-to-message", direction: adjustedDirection, mode }, TIMEOUT.GENERATION);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setStructure(data.results);
      setStep("structured");
      return data.results;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to generate structure"));
      setStep("interpreted");
      return null;
    }
  }, [mode]);

  const buildMessage = useCallback(async (struct: MessageStructure, buildType: BuildType) => {
    setStep("building");
    setBuiltMessage(null);
    try {
      const { data, error } = await invokeEdgeFunction("orchestrator", { action: "build", source_feature: "notes-to-message", structure: { ...struct, buildType } }, TIMEOUT.GENERATION);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setBuiltMessage(data.results);
      setStep("built");
      return data.results;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to build message"));
      setStep("structured");
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    setStep("idle");
    setInterpretation(null);
    setStructure(null);
    setBuiltMessage(null);
  }, []);

  return {
    step, interpretation, structure, builtMessage, mode,
    setMode, interpret, generateStructure, buildMessage, reset, setStep,
  };
}
