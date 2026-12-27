import { useCallback, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import {
  applyEmphasis, hasMarks, linesForEmphasis, removeEmphasis, unstyledLines, type EmphasisMark,
} from "@/lib/emphasis";
import { sectionHtml, type DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";

/** Whether this preacher's own marking has been learned (voice_profiles.emphasis_style). */
function useHasEmphasisStyle(): boolean {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["emphasis-style", user?.id],
    enabled: !!user?.id,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("voice_profiles")
        .select("id")
        .eq("user_id", user!.id)
        .not("emphasis_style" as any, "is", null)
        .limit(1);
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
  });
  return data === true;
}

export const isStyled = (s: DraftSection) => !!s.emphasis && hasMarks(s.contentHtml);
const written = (s: DraftSection) => s.visible && !s.suppressed && linesForEmphasis(sectionHtml(s)).length > 0;

/**
 * "My bold & highlight": marks the message the way this preacher marks his own manuscripts.
 * It adds and removes formatting only; the words are never sent back by the server at all.
 */
export function useEmphasisStyle(sections: DraftSection[], onSectionsChange: (s: DraftSection[]) => void) {
  const available = useHasEmphasisStyle();
  const [working, setWorking] = useState(false);
  // The page can change while the marks are being chosen: always work on what is there now.
  const now = useRef(sections);
  now.current = sections;

  const present = sections.filter(written);
  const on = present.some(isStyled);
  /** Sections with writing the style has not reached: new, or edited since. */
  const behind = on
    ? present.filter((s) => !isStyled(s) || unstyledLines(sectionHtml(s), s.emphasis!.before).length > 0).map((s) => s.id)
    : [];

  const put = useCallback(async (ids?: string[]) => {
    const targets = now.current.filter((s) => written(s) && (!ids || ids.includes(s.id)))
      .map((s) => ({ id: s.id, label: s.label, lines: linesForEmphasis(sectionHtml(s)) }));
    if (!targets.length || working) return;
    setWorking(true);
    try {
      const { data, error } = await invokeEdgeFunction<{ sections: Array<{ id: string; marks: EmphasisMark[] }> }>(
        "apply-emphasis", { sections: targets }, TIMEOUT.GENERATION,
      );
      const marked = new Map((data?.sections ?? []).filter((s) => s.marks.length).map((s) => [s.id, s.marks]));
      if (error || !marked.size) {
        toast.error(error?.message ?? "Your bold and highlight could not be added. Your message is unchanged. Please try again.");
        return;
      }
      onSectionsChange(now.current.map((s) => {
        const marks = marked.get(s.id);
        const sent = targets.find((t) => t.id === s.id);
        if (!marks || !sent) return s;
        const html = sectionHtml(s);
        const before = isStyled(s) ? removeEmphasis(html, s.emphasis!.before) : html;
        const known = isStyled(s) ? new Set(linesForEmphasis(s.emphasis!.before)) : undefined;
        const styled = applyEmphasis(html, sent.lines, marks, known);
        return styled === html ? s : { ...s, contentHtml: styled, emphasis: { before } };
      }));
      toast.success("Your bold and highlight are on. Not a word was changed.");
    } finally {
      setWorking(false);
    }
  }, [onSectionsChange, working]);

  const takeOff = useCallback((ids?: string[]) => {
    onSectionsChange(now.current.map((s) => (isStyled(s) && (!ids || ids.includes(s.id))
      ? { ...s, contentHtml: removeEmphasis(s.contentHtml!, s.emphasis!.before), emphasis: undefined }
      : s)));
  }, [onSectionsChange]);

  return { available, on, working, behind, put, takeOff };
}
