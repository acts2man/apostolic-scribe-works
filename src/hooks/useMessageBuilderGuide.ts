import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";

// Reads the admin-editable Message Builder "Getting Started" guide sections
// (RLS: authenticated read, admin write via has_role). Mirrors useVictoryGuide;
// the message_builder_guide_sections table is in the generated types, so this
// queries it directly (no `as any` needed).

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

export function useMessageBuilderGuide() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["message-builder-guide"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("message_builder_guide_sections")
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
        .from("message_builder_guide_sections")
        .select("id")
        .eq("section_key", patch.section_key)
        .limit(1)
        .maybeSingle();
      if (selErr) throw selErr;

      if (found && (found as any).id) {
        const { error } = await supabase
          .from("message_builder_guide_sections")
          .update({
            title: patch.title,
            body_html: patch.body_html,
            display_order: patch.display_order,
            is_published: patch.is_published,
          })
          .eq("id", (found as any).id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("message_builder_guide_sections").insert(patch);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["message-builder-guide"] });
      toast.success("Guide section saved");
    },
    onError: (e: any) => toast.error(displayError(e, "Failed to save guide section")),
  });

  return { sections: query.data ?? [], isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch, upsertSection };
}
