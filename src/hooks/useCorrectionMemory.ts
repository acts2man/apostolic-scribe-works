import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

interface CorrectionStats {
  total: number;
  by_type: Record<string, number>;
  by_engine: Record<string, number>;
  approvals: number;
  corrections_count: number;
  most_corrected_engine: string | null;
  most_common_error: string | null;
}

export function useCorrectionMemory() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitQuickFeedback = useCallback(async (
    feedbackTag: string,
    options?: {
      targetSection?: string;
      sourceFeature?: string;
      sermonId?: string | null;
      scriptureRefs?: string[];
    }
  ) => {
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("correction-ingestion", {
        body: {
          action: "quick_feedback",
          feedback_tag: feedbackTag,
          target_section: options?.targetSection,
          source_feature: options?.sourceFeature || "sermon_builder",
          sermon_id: options?.sermonId,
          scripture_refs: options?.scriptureRefs || [],
        },
      });
      if (error) throw new Error(error.message);
      if (data?.is_approval) {
        toast.success("Pattern approved — system will preserve this");
      } else {
        toast.success("Correction recorded — system will learn from this");
      }
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to submit feedback"));
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const submitDetailedFeedback = useCallback(async (
    feedbackText: string,
    options?: {
      originalOutput?: string;
      revisedOutput?: string;
      artifactType?: string;
      targetSection?: string;
      sourceFeature?: string;
      sermonId?: string | null;
      scriptureRefs?: string[];
    }
  ) => {
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("correction-ingestion", {
        body: {
          action: "submit",
          feedback_text: feedbackText,
          original_output: options?.originalOutput,
          revised_output: options?.revisedOutput,
          artifact_type: options?.artifactType,
          target_section: options?.targetSection,
          source_feature: options?.sourceFeature || "sermon_builder",
          sermon_id: options?.sermonId,
          scripture_refs: options?.scriptureRefs || [],
        },
      });
      if (error) throw new Error(error.message);
      toast.success("Correction analyzed and stored");
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to submit correction"));
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const submitRevisionComparison = useCallback(async (
    originalOutput: string,
    revisedOutput: string,
    options?: {
      sourceFeature?: string;
      sermonId?: string | null;
      scriptureRefs?: string[];
    }
  ) => {
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("correction-ingestion", {
        body: {
          action: "compare_revision",
          original_output: originalOutput,
          revised_output: revisedOutput,
          source_feature: options?.sourceFeature || "sermon_builder",
          sermon_id: options?.sermonId,
          scripture_refs: options?.scriptureRefs || [],
        },
      });
      if (error) throw new Error(error.message);
      toast.success("Revision analyzed — system learning from your changes");
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to compare revisions"));
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const submitApproval = useCallback(async (
    approvedText: string,
    options?: {
      artifactType?: string;
      sourceFeature?: string;
      sermonId?: string | null;
      scriptureRefs?: string[];
      notes?: string;
    }
  ) => {
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("correction-ingestion", {
        body: {
          action: "approve",
          approved_text: approvedText,
          artifact_type: options?.artifactType,
          source_feature: options?.sourceFeature || "sermon_builder",
          sermon_id: options?.sermonId,
          scripture_refs: options?.scriptureRefs || [],
          notes: options?.notes,
        },
      });
      if (error) throw new Error(error.message);
      toast.success("Pattern approved — system will remember this");
      return data;
    } catch (e: any) {
      toast.error(displayError(e, "Failed to store approval"));
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const getStats = useCallback(async (): Promise<CorrectionStats | null> => {
    try {
      const { data, error } = await supabase.functions.invoke("correction-ingestion", {
        body: { action: "get_stats" },
      });
      if (error) throw new Error(error.message);
      return data as CorrectionStats;
    } catch {
      return null;
    }
  }, []);

  return {
    submitQuickFeedback,
    submitDetailedFeedback,
    submitRevisionComparison,
    submitApproval,
    getStats,
    isSubmitting,
  };
}
