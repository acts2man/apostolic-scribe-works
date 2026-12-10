import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

export interface AreaProgressionStep {
  key: string;
  title: string;
  detail_html: string;
}
export interface AreaScriptureRef {
  reference: string;
  text: string;
}
export interface AreaPractice {
  cadence?: string;
  tracking_type?: string;
  [k: string]: unknown;
}

export interface AreaTeaching {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  archetype: string;
  is_keystone: boolean;
  display_order: number;
  is_published: boolean;
  why_html: string | null;
  principle_html: string | null;
  accountability_html: string | null;
  progression: AreaProgressionStep[];
  practice: AreaPractice;
  scripture_anchor: AreaScriptureRef[];
  created_at: string;
  updated_at: string;
}

export type AreaTeachingPatch = Partial<
  Pick<
    AreaTeaching,
    | "title" | "tagline" | "display_order" | "is_published"
    | "why_html" | "principle_html" | "accountability_html"
    | "progression" | "practice" | "scripture_anchor"
  >
>;

export function useAreaTeachings() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["area-teachings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_area_teachings" as any)
        .select("*")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as AreaTeaching[];
    },
  });

  const updateArea = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: AreaTeachingPatch }) => {
      const { error } = await supabase
        .from("victory_area_teachings" as any)
        .update(patch as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["area-teachings"] });
      toast.success("Area teaching saved");
    },
    onError: (e: any) => toast.error(displayError(e, "Failed to save area teaching")),
  });

  return { areas: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, updateArea };
}
