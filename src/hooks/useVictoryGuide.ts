import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

// Reads the admin-editable Getting Started guide sections (RLS: authenticated read,
// admin write). The table isn't in the generated types yet, so we query via `as any`.

export interface GuideSectionRow {
  id?: string;
  section_key: string;
  title: string;
  body_html: string | null;
  display_order: number;
  is_published: boolean;
}

export interface GuideSectionPatch {
  section_key: string;
  title: string;
  body_html: string;
  display_order: number;
  is_published: boolean;
}

export function useVictoryGuide() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["victory-guide"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("victory_guide_sections" as any)
        .select("*")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as GuideSectionRow[];
    },
  });

  // Manual upsert by section_key — robust whether or not section_key has a unique index.
  const upsertSection = useMutation({
    mutationFn: async (patch: GuideSectionPatch) => {
      const { data: found, error: selErr } = await supabase
        .from("victory_guide_sections" as any)
        .select("id")
        .eq("section_key", patch.section_key)
        .limit(1)
        .maybeSingle();
      if (selErr) throw selErr;

      if (found && (found as any).id) {
        const { error } = await supabase
          .from("victory_guide_sections" as any)
          .update({
            title: patch.title,
            body_html: patch.body_html,
            display_order: patch.display_order,
            is_published: patch.is_published,
          })
          .eq("id", (found as any).id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("victory_guide_sections" as any).insert(patch);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["victory-guide"] });
      toast.success("Guide section saved");
    },
    onError: (e: any) => toast.error(displayError(e, "Failed to save guide section")),
  });

  return { sections: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, upsertSection };
}
