import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ManuscriptEditor from "@/components/manuscript/ManuscriptEditor";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";

/**
 * Standalone /manuscript route wrapper.
 *
 * This is the STANDALONE entry mode for the Preach editor, kept only for the
 * NotesWorkspace deep-link ("Open in Preach Mode"), which stashes the sermon in
 * sessionStorage and navigates here. SermonBuilder no longer uses this route — it
 * renders <ManuscriptEditor /> as an in-place overlay so nothing unmounts.
 *
 * All the editing, extraction, and save logic lives in the shared ManuscriptEditor
 * (including the destroyed-editor guard). Only entry (read sessionStorage + refresh
 * from the DB) and exit (navigate back to /notes) differ from overlay mode.
 */
export default function ManuscriptWorkspace() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [resolved, setResolved] = useState<{
    sermonId: string | null;
    title: string;
    anchorStatement: string;
    sections: DraftSection[];
  } | null>(null);

  useEffect(() => {
    // Wait for the session to resolve before doing anything. The DB refresh below
    // is owner-scoped, so running it with user === null would skip it and seed the
    // editor from the (possibly stale) sessionStorage snapshot instead. The editor
    // reads initialSections into state once, so a later re-run cannot correct it —
    // and the next save would write that stale copy over the newer manuscript.
    if (authLoading) return;
    (async () => {
      try {
        const raw = sessionStorage.getItem("manuscript_workspace_data");
        if (!raw) { navigate("/notes"); return; }
        const data = JSON.parse(raw);
        const sId: string | null = data.sermonId ?? null;

        let nextTitle = data.title || "Untitled Message";
        let nextAnchor = data.anchorStatement || "";
        let nextSections: DraftSection[] = data.sections || [];

        // Refresh from the DB so we always open the latest persisted version.
        if (sId && user) {
          const { data: row, error } = await supabase
            .from("sermons")
            .select("title, content")
            .eq("id", sId)
            .eq("user_id", user.id)
            .maybeSingle();
          if (!error && row) {
            const content = (row.content as Record<string, any>) || {};
            if (content.manuscript) {
              nextTitle = content.manuscript.title || row.title || nextTitle;
              nextAnchor = content.manuscript.anchorStatement ?? nextAnchor;
              if (Array.isArray(content.manuscript.sections) && content.manuscript.sections.length > 0) {
                nextSections = content.manuscript.sections;
              }
            } else if (row.title) {
              nextTitle = row.title;
            }
          }
        }

        setResolved({ sermonId: sId, title: nextTitle, anchorStatement: nextAnchor, sections: nextSections });
      } catch {
        navigate("/notes");
      }
    })();
  }, [navigate, user?.id, authLoading]);

  // While the saved copy is being fetched, hold the page's own frame (bar, toolbar strip,
  // paper) rather than showing the bare document behind it.
  if (!resolved) {
    return (
      <div className="mx mx-npage mx-ppage" aria-busy="true" aria-label="Opening the Preach editor">
        <div className="mx-nbar" />
        <div className="mx-ntools mx-wide" style={{ minHeight: 55 }} />
        <div className="mx-nscroll" />
      </div>
    );
  }

  return (
    <ManuscriptEditor
      sermonId={resolved.sermonId}
      initialTitle={resolved.title}
      initialAnchorStatement={resolved.anchorStatement}
      initialSections={resolved.sections}
      onClose={() => navigate("/notes")}
    />
  );
}
