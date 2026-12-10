import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export interface AuditCategory {
  category: string;
  status: "pass" | "partial" | "fail";
  explanation: string;
  what_went_wrong: string | null;
  what_should_have_happened: string | null;
}

export interface AuditVerdict {
  fidelity_score: number;
  voice_similarity: number;
  structural_accuracy: number;
  depth_accuracy: number;
  cadence_authenticity: number;
}

export interface SystemAuditRecord {
  id: string;
  output_type: string;
  audit_categories: AuditCategory[];
  critical_failures: string[];
  root_causes: Record<string, string>;
  verdict: AuditVerdict;
  engines_executed: string[];
  engines_skipped: string[];
  created_at: string;
}

export function useSystemAudit() {
  const [audits, setAudits] = useState<SystemAuditRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAudits = useCallback(async (limit = 20) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("system_audits" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      setAudits((data as any[]) || []);
    } catch (e: any) {
      toast.error(displayError(e, "Failed to load audits"));
    } finally {
      setLoading(false);
    }
  }, []);

  const triggerManualAudit = useCallback(async (output: any, outputType: string, outputId?: string) => {
    try {
      const { data, error } = await invokeEdgeFunction("system-audit", { output, output_type: outputType, output_id: outputId || null, pipeline_metadata: null }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if (data?.ok === false) throw new Error(data.error);
      toast.success("Audit complete");
      return data.audit;
    } catch (e: any) {
      toast.error(displayError(e, "Audit failed"));
      return null;
    }
  }, []);

  return { audits, loading, fetchAudits, triggerManualAudit };
}
