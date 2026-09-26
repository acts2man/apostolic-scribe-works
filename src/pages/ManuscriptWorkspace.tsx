import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  BookOpen, ZoomIn, ZoomOut, Maximize2, Minimize2, Presentation,
  ChevronUp, ChevronDown, List, X, Check, ArrowLeft, ChevronLeft, MoreHorizontal,
  Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, Heading3,
  AlignLeft, AlignCenter, AlignRight, ListOrdered, Undo2, Redo2,
  Highlighter, FileText, Edit3, Eye, Minus, Save, Strikethrough,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import MicButton from "@/components/ui/MicButton";
import PulpitMode from "@/components/manuscript/PulpitMode";
import SECTION_ICONS from "@/components/icons/SectionIcons";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";

const SECTION_HEADINGS: Record<string, string> = {
  scripture: "Scripture",
  context: "Context",
  tension: "Tension",
  revelation: "Revelation",
  application: "Application",
  propheticBuild: "Prophetic Build",
  altarCall: "Altar Call",
  apostolicInsight: "Apostolic Insight",
  extraNotes: "Notes",
};

/** Convert sections to a single HTML document for the TipTap editor.
 *  Prefers the durable per-section `contentHtml`; falls back to plain `content`. */
function sectionsToHTML(sections: DraftSection[], title: string, anchorStatement: string): string {
  let html = "";
  if (title) html += `<h1>${escapeHtml(title)}</h1>`;
  if (anchorStatement) html += `<p><em>"${escapeHtml(anchorStatement)}"</em></p><hr/>`;

  const visible = sections.filter(s => s.visible && !s.suppressed && (s.contentHtml?.trim() || s.content?.trim()));
  for (const section of visible) {
    const heading = SECTION_HEADINGS[section.id] || section.label;
    html += `<h2>${escapeHtml(heading)}</h2>`;
    if (section.contentHtml && section.contentHtml.trim()) {
      // Use the durable rich content as-is — keeps bold/italic/lists/highlight intact.
      html += section.contentHtml;
    } else {
      const paragraphs = (section.content || "").split(/\n\n+/).filter(Boolean);
      for (const p of paragraphs) {
        const lines = p.split(/\n/).map(escapeHtml).join("<br/>");
        html += `<p>${lines}</p>`;
      }
    }
  }
  return html;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const ZOOM_LEVELS = [85, 100, 115, 130, 150];

export default function ManuscriptWorkspace() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [anchorStatement, setAnchorStatement] = useState("");
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [zoomIndex, setZoomIndex] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  // Save state must reflect what actually happened, not intent:
  //  - "saved"   → confirmed written to the sermons DB row
  //  - "local"   → only in sessionStorage (no DB id / no auth); NOT a real save
  //  - "unsaved" → edits made since the last successful save
  // "local" is rendered distinctly so it can never be mistaken for "Saved" (Bug 1a).
  const [saveState, setSaveState] = useState<"saved" | "local" | "unsaved">("saved");
  const [contentLoaded, setContentLoaded] = useState(false);
  const [sermonId, setSermonId] = useState<string | null>(null);
  const [isPersisting, setIsPersisting] = useState(false);
  // Pulpit Mode: a self-contained voice-follow teleprompter overlay. We snapshot
  // the editor's HTML on open so the overlay never reaches back into the editor.
  const [pulpitOpen, setPulpitOpen] = useState(false);
  const [pulpitHtml, setPulpitHtml] = useState("");

  const zoom = ZOOM_LEVELS[zoomIndex];
  const fontSize = zoom / 100;

  // Load data from sessionStorage on mount; if a sermonId is present,
  // refresh from the database so we always have the latest persisted version.
  useEffect(() => {
    (async () => {
      try {
        const raw = sessionStorage.getItem("manuscript_workspace_data");
        if (!raw) { navigate("/sermons"); return; }
        const data = JSON.parse(raw);
        const sId: string | null = data.sermonId ?? null;
        setSermonId(sId);

        let nextTitle = data.title || "Untitled Message";
        let nextAnchor = data.anchorStatement || "";
        let nextSections: DraftSection[] = data.sections || [];

        if (sId) {
          const { data: row, error } = await supabase
            .from("sermons")
            .select("title, content")
            .eq("id", sId)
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

        setTitle(nextTitle);
        setTitleDraft(nextTitle);
        setAnchorStatement(nextAnchor);
        setSections(nextSections);
        setContentLoaded(true);
      } catch {
        navigate("/sermons");
      }
    })();
  }, [navigate]);

  // TipTap editor
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: {},
        orderedList: {},
        horizontalRule: {},
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({
        placeholder: "Begin writing your sermon manuscript…",
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content: "",
    editorProps: {
      attributes: {
        class: "manuscript-tiptap focus:outline-none",
      },
    },
    onUpdate: () => {
      setSaveState("unsaved");
    },
  });

  // Set content once sections are loaded and editor is ready
  useEffect(() => {
    if (editor && contentLoaded && sections.length > 0) {
      const html = sectionsToHTML(sections, title, anchorStatement);
      if (html) {
        editor.commands.setContent(html, { emitUpdate: false });
      }
    }
  }, [contentLoaded, editor]);

  // Convert the editor HTML back into the sections structure so edits persist.
  // CRITICAL: We preserve the inner HTML of each section (bold/italic/underline/
  // highlight/headings/lists) — never strip to plain text. The plain `content`
  // is derived as a fallback for AI engines and the outline summary.
  const extractSectionsFromEditor = useCallback((): { newTitle: string; newAnchor: string; newSections: DraftSection[] } => {
    if (!editor) return { newTitle: title, newAnchor: anchorStatement, newSections: sections };
    const html = editor.getHTML();
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
    const root = doc.body.firstChild as HTMLElement | null;
    if (!root) return { newTitle: title, newAnchor: anchorStatement, newSections: sections };

    // Build a label → id map (case/space insensitive)
    const labelToId: Record<string, string> = {};
    Object.entries(SECTION_HEADINGS).forEach(([id, label]) => {
      labelToId[label.toLowerCase().trim()] = id;
    });
    sections.forEach(s => {
      labelToId[(s.label || "").toLowerCase().trim()] = s.id;
    });

    let extractedTitle = title;
    let extractedAnchor = anchorStatement;
    // For each section we collect a list of HTML element strings (preserving inline formatting).
    const sectionHtml: Record<string, string[]> = {};
    let currentSectionId: string | null = null;
    let sawTitle = false;
    let sawAnchor = false;

    const blockToText = (el: Element): string => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
      return (clone.textContent || "").trim();
    };

    Array.from(root.children).forEach(child => {
      const tag = child.tagName.toLowerCase();
      if (tag === "h1" && !sawTitle) {
        extractedTitle = (child.textContent || "").trim() || title;
        sawTitle = true;
        return;
      }
      if (!sawAnchor && tag === "p" && child.querySelector("em")) {
        const t = (child.textContent || "").trim().replace(/^["']|["']$/g, "");
        if (t) extractedAnchor = t;
        sawAnchor = true;
        return;
      }
      if (tag === "hr") return;
      if (tag === "h2") {
        const label = (child.textContent || "").toLowerCase().trim();
        currentSectionId = labelToId[label] || null;
        if (currentSectionId && !sectionHtml[currentSectionId]) {
          sectionHtml[currentSectionId] = [];
        }
        return;
      }
      if (currentSectionId) {
        // Preserve the full outerHTML of this child (with <strong>, <em>, <u>, <mark>, <ul>, <li>, …)
        const outer = (child as HTMLElement).outerHTML?.trim();
        if (outer) sectionHtml[currentSectionId].push(outer);
      }
    });

    // Determine the order in which sections appear in the editor (so reorders persist).
    const editorOrder: string[] = [];
    Array.from(root.children).forEach(child => {
      if (child.tagName.toLowerCase() === "h2") {
        const id = labelToId[(child.textContent || "").toLowerCase().trim()];
        if (id && !editorOrder.includes(id)) editorOrder.push(id);
      }
    });

    const updated = sections.map(s => {
      const blocks = sectionHtml[s.id];
      if (blocks === undefined) {
        // Section header is no longer present in the editor → user removed it. Suppress it
        // so it stays removed across modes (Draft / Outline / Preach).
        return { ...s, visible: false, suppressed: true, content: "", contentHtml: "" };
      }
      const joinedHtml = blocks.join("");
      const plainDoc = new DOMParser().parseFromString(`<div>${joinedHtml}</div>`, "text/html");
      const plainRoot = plainDoc.body.firstChild as HTMLElement | null;
      if (plainRoot) {
        plainRoot.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
        Array.from(plainRoot.children).forEach((c, i) => {
          if (i > 0) c.before(plainDoc.createTextNode("\n\n"));
        });
      }
      const plain = (plainRoot?.textContent || "").trim();
      return {
        ...s,
        content: plain,
        contentHtml: joinedHtml,
        visible: true,
        suppressed: false,
      };
    });

    // Reorder: sections present in the editor follow the editor order; suppressed/missing
    // ones keep their relative order at the end so restoring them preserves intent.
    const inEditor = editorOrder
      .map(id => updated.find(s => s.id === id))
      .filter(Boolean) as DraftSection[];
    const notInEditor = updated.filter(s => !editorOrder.includes(s.id));
    const newSections = [...inEditor, ...notInEditor];

    return { newTitle: extractedTitle, newAnchor: extractedAnchor, newSections };
  }, [editor, sections, title, anchorStatement]);

  // Save changes back to sessionStorage AND persist to the sermons table
  // so manuscript edits survive a page refresh.
  const syncBack = useCallback(async (opts?: { showToast?: boolean }) => {
    const { newTitle, newAnchor, newSections } = extractSectionsFromEditor();
    setTitle(newTitle);
    setAnchorStatement(newAnchor);
    setSections(newSections);
    const data = { title: newTitle, anchorStatement: newAnchor, sections: newSections, mode: "preach", sermonId };
    sessionStorage.setItem("manuscript_workspace_data", JSON.stringify(data));

    if (sermonId && user) {
      setIsPersisting(true);
      try {
        const { data: row } = await supabase
          .from("sermons")
          .select("content")
          .eq("id", sermonId)
          .maybeSingle();
        const existing = (row?.content as Record<string, any>) || {};
        const merged = {
          ...existing,
          manuscript: {
            title: newTitle,
            anchorStatement: newAnchor,
            sections: newSections,
            updated_at: new Date().toISOString(),
          },
        };
        // .eq("user_id") is defense-in-depth on top of RLS; .select("id") returns
        // the affected rows so we can detect a zero-row no-op. A Supabase UPDATE
        // that matches no rows resolves with error === null, so without this check
        // a stale/wrong id or an RLS rejection is indistinguishable from a real
        // save and the UI would falsely report "Saved" (Bug 1c).
        const { data: updatedRows, error } = await supabase
          .from("sermons")
          .update({ title: newTitle || "Untitled Message", content: merged as any })
          .eq("id", sermonId)
          .eq("user_id", user.id)
          .select("id");
        if (error) {
          console.error("[Manuscript] save failed:", error);
          if (opts?.showToast) toast.error("Could not save changes. Please try again.");
          return;
        }
        if (!updatedRows || updatedRows.length === 0) {
          console.error("[Manuscript] save matched 0 rows — nothing persisted (stale id or RLS).");
          if (opts?.showToast) toast.error("Could not save changes. Please try again.");
          return;
        }
        if (opts?.showToast) toast.success("Manuscript saved");
        setSaveState("saved");
      } finally {
        setIsPersisting(false);
      }
    } else {
      // No DB id (or no auth): edits live ONLY in sessionStorage. This is NOT a real
      // save — mark it "local" so the header shows a visibly distinct state instead
      // of "Saved" (Bug 1a). With the Builder now creating the row before opening
      // Preach (Bug 1b), this branch should be reachable only in edge cases.
      if (opts?.showToast) {
        toast.info("Saved locally — open from a saved sermon to persist across refreshes.");
      }
      setSaveState("local");
    }
  }, [extractSectionsFromEditor, sermonId, user]);

  const handleBack = async () => {
    // CRITICAL: await the save before navigating. Otherwise the Builder will
    // re-fetch the DB row before our update has landed and overwrite the
    // freshly-edited sessionStorage payload with the stale pre-save version.
    try {
      await syncBack();
    } catch {}
    sessionStorage.setItem("manuscript_workspace_return", "true");
    navigate("/sermons");
  };

  const handleSave = useCallback(() => {
    void syncBack({ showToast: true });
  }, [syncBack]);

  // Bug 1d — Never silently lose edits when the user leaves via the browser back
  // button, a tab close, or a sidebar link (none of which run handleBack/handleSave).
  // Refs keep the once-registered handlers pointed at the latest save fn + state
  // without re-subscribing. This is a best-effort flush, NOT a full debounced
  // autosave (deliberately out of scope for this PR).
  const syncBackRef = useRef(syncBack);
  const saveStateRef = useRef(saveState);
  useEffect(() => { syncBackRef.current = syncBack; }, [syncBack]);
  useEffect(() => { saveStateRef.current = saveState; }, [saveState]);
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStateRef.current === "unsaved") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      // Flush on unmount (fire-and-forget — a cleanup fn can't await). This effect
      // is registered after useEditor, so it cleans up before the editor is torn
      // down; the editor is still readable here.
      if (saveStateRef.current === "unsaved") {
        try { void syncBackRef.current(); } catch {}
      }
    };
  }, []);

  const zoomIn = () => setZoomIndex(prev => Math.min(prev + 1, ZOOM_LEVELS.length - 1));
  const zoomOut = () => setZoomIndex(prev => Math.max(prev - 1, 0));

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleTranscript = useCallback((text: string) => {
    if (editor) {
      editor.chain().focus().insertContent(text + " ").run();
    }
  }, [editor]);

  // Snapshot the manuscript and open the voice-follow teleprompter.
  const openPulpit = useCallback(() => {
    if (!editor) return;
    setPulpitHtml(editor.getHTML());
    setPulpitOpen(true);
  }, [editor]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editingTitle) return;
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editingTitle, handleSave]);

  if (!editor) return null;

  return (
    <div className="mos-manuscript fixed inset-0 z-50 flex flex-col">
      {/* ═══ MOBILE TOP BAR (md:hidden) ═══ */}
      {!focusMode && (
        <header className="md:hidden flex items-center justify-between px-3 py-2 border-b border-border bg-background shrink-0">
          <button
            onClick={handleBack}
            className="flex items-center gap-1 text-sm text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Builder
          </button>
          <span className="text-sm font-medium truncate max-w-[160px] text-foreground">
            {title || "Untitled"}
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={openPulpit}
              className="p-1 text-accent"
              aria-label="Pulpit Mode"
              title="Pulpit Mode"
            >
              <Presentation className="h-4 w-4" />
            </button>
            <button
              onClick={handleSave}
              className={cn(
                "p-1",
                saveState === "unsaved" ? "text-accent"
                  : saveState === "local" ? "text-amber-500"
                  : "text-muted-foreground/50",
              )}
              aria-label={saveState === "local" ? "Saved locally (not persisted)" : "Save"}
              title={saveState === "local" ? "Saved locally — not persisted to your account" : "Save"}
            >
              <Save className="h-4 w-4" />
            </button>
            <button
              onClick={() => editor.chain().focus().undo().run()}
              className="p-1 text-muted-foreground"
              aria-label="More"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}

      {/* ═══ MOBILE FORMATTING TOOLBAR (md:hidden) ═══ */}
      {!focusMode && (
        <div className="md:hidden flex items-center gap-1 px-2 py-1 border-b border-border overflow-x-auto scrollbar-hide bg-background shrink-0">
          <ToolBtn active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
            <Bold className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
            <Italic className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline">
            <UnderlineIcon className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough">
            <Strikethrough className="h-4 w-4" />
          </ToolBtn>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
          <ToolBtn active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">
            <Heading1 className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">
            <Heading2 className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3">
            <Heading3 className="h-4 w-4" />
          </ToolBtn>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
          <ToolBtn active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
            <List className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list">
            <ListOrdered className="h-4 w-4" />
          </ToolBtn>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
          <ToolBtn active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()} title="Align left">
            <AlignLeft className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()} title="Align center">
            <AlignCenter className="h-4 w-4" />
          </ToolBtn>
          <ToolBtn active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()} title="Align right">
            <AlignRight className="h-4 w-4" />
          </ToolBtn>
          <Separator orientation="vertical" className="h-5 mx-1 shrink-0" />
          <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Section break">
            <Minus className="h-4 w-4" />
          </ToolBtn>
          <div className="flex items-center shrink-0 ml-1">
            <MicButton onTranscript={handleTranscript} size="sm" className="shrink-0" />
          </div>
        </div>
      )}

      {/* ═══ DESKTOP TOP WORKSPACE BAR (hidden on mobile) ═══ */}
      {!focusMode && (
        <header className="hidden md:flex items-center justify-between px-4 md:px-6 py-2 border-b border-border/20 bg-card/60 backdrop-blur-md shrink-0">
          {/* Left: Back + Title */}
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="sm" onClick={handleBack} className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground shrink-0">
              <ArrowLeft className="h-3.5 w-3.5" /> Builder
            </Button>
            <div className="w-px h-5 bg-border/20 shrink-0" />

            {editingTitle ? (
              <div className="flex items-center gap-1.5 min-w-0">
                <Input
                  value={titleDraft}
                  onChange={e => setTitleDraft(e.target.value)}
                  className="h-8 text-sm font-display font-semibold bg-transparent border-accent/20 max-w-[300px]"
                  autoFocus
                  onKeyDown={e => {
                    if (e.key === "Enter") { setTitle(titleDraft); setEditingTitle(false); }
                    if (e.key === "Escape") { setTitleDraft(title); setEditingTitle(false); }
                  }}
                />
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setTitle(titleDraft); setEditingTitle(false); }}>
                  <Check className="h-3 w-3 text-accent" />
                </Button>
              </div>
            ) : (
              <button
                onClick={() => { setTitleDraft(title); setEditingTitle(true); }}
                className="group flex items-center gap-1.5 min-w-0"
              >
                <FileText className="h-3.5 w-3.5 text-accent/50 shrink-0" />
                <span className="text-sm font-display font-semibold text-foreground truncate max-w-[240px]">{title}</span>
                <Edit3 className="h-3 w-3 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </button>
            )}
          </div>

          {/* Center: Preach Mode label */}
          <div className="hidden md:flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold text-accent bg-accent/8 border border-accent/12">
            <BookOpen className="h-3 w-3" /> Preach Editor
          </div>

          {/* Right: controls */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSave}
              className={cn(
                "h-8 gap-1.5 text-xs",
                saveState === "unsaved" ? "text-accent"
                  : saveState === "local" ? "text-amber-500"
                  : "text-muted-foreground/40",
              )}
              title={saveState === "local" ? "Saved locally — not persisted to your account" : undefined}
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                {saveState === "unsaved" ? "Save" : saveState === "local" ? "Saved locally" : "Saved"}
              </span>
            </Button>

            <div className="w-px h-4 bg-border/15" />

            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().undo().run()} className="h-7 w-7 p-0">
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().redo().run()} className="h-7 w-7 p-0">
              <Redo2 className="h-3.5 w-3.5" />
            </Button>

            <div className="w-px h-4 bg-border/15" />

            <Button variant="ghost" size="sm" onClick={zoomOut} disabled={zoomIndex === 0} className="h-7 w-7 p-0 disabled:opacity-20">
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="text-[10px] text-muted-foreground/60 w-9 text-center font-mono select-none">{zoom}%</span>
            <Button variant="ghost" size="sm" onClick={zoomIn} disabled={zoomIndex === ZOOM_LEVELS.length - 1} className="h-7 w-7 p-0 disabled:opacity-20">
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>

            <div className="w-px h-4 bg-border/15" />

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFocusMode(f => !f)}
              className={cn("h-7 w-7 p-0", focusMode && "text-accent")}
              title="Focus mode"
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>

            <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="h-7 w-7 p-0">
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </Button>

            <div className="w-px h-4 bg-border/15" />

            <Button
              variant="ghost"
              size="sm"
              onClick={openPulpit}
              className="h-7 gap-1.5 px-2 text-xs text-accent hover:bg-accent/10"
              title="Pulpit Mode — your message follows you"
            >
              <Presentation className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Pulpit</span>
            </Button>
          </div>
        </header>
      )}

      {/* ═══ DESKTOP RICH EDITOR TOOLBAR (hidden on mobile) ═══ */}
      {!focusMode && (
        <div className="hidden md:flex flex-wrap items-center gap-0.5 px-4 md:px-6 py-1.5 border-b border-border/15 bg-card/30 shrink-0">
          <ToolBtn active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold (⌘B)">
            <Bold className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic (⌘I)">
            <Italic className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline (⌘U)">
            <UnderlineIcon className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Highlight">
            <Highlighter className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          <ToolBtn active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Title">
            <Heading1 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Section Heading">
            <Heading2 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Sub-Heading">
            <Heading3 className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          <ToolBtn active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()} title="Align Left">
            <AlignLeft className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()} title="Align Center">
            <AlignCenter className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()} title="Align Right">
            <AlignRight className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          <ToolBtn active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet List">
            <List className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered List">
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Section Break">
            <Minus className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          <div className="flex items-center shrink-0">
            <MicButton onTranscript={handleTranscript} size="sm" className="shrink-0" />
          </div>
        </div>
      )}

      {/* Focus mode escape */}
      {focusMode && (
        <button
          onClick={() => setFocusMode(false)}
          className="fixed top-3 right-3 z-50 h-8 px-3 rounded-lg bg-card/80 backdrop-blur border border-border/20 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
        >
          <X className="h-3 w-3" /> Exit Focus
        </button>
      )}

      {/* ═══ DOCUMENT CANVAS ═══ */}
      <div className="flex-1 min-h-0 overflow-y-auto manuscript-scroll-area">
        {/* On mobile: full-width clean canvas matching the Notes editor.
            On desktop (≥md): keep the framed manuscript page. */}
        <div
          className={cn(
            "mx-auto transition-all duration-300",
            // Mobile: full width, 16px side padding, no max-width
            "max-w-full px-4 py-6",
            // Desktop overrides
            "md:max-w-[1020px] md:px-10",
            focusMode ? "md:py-24" : "md:py-14",
          )}
        >
          <div
            className={cn(
              // Mobile: no card chrome — flat background like Notes editor
              "min-h-[80vh] bg-transparent border-0 shadow-none px-0 py-0",
              // Desktop: full manuscript page treatment
              "md:manuscript-page md:rounded-xl md:bg-[hsl(0_0%_100%)] md:dark:bg-[hsl(0_0%_6.5%)] md:border md:border-border/20 md:px-20 md:py-20",
              "transition-all duration-300",
            )}
            style={{
              fontSize: `${fontSize}rem`,
              lineHeight: "1.95",
            }}
          >
            <div className="manuscript-editor-content">
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>
      </div>

      {/* ═══ PULPIT MODE — voice-follow teleprompter overlay (self-contained) ═══ */}
      {pulpitOpen && (
        <PulpitMode html={pulpitHtml} onClose={() => setPulpitOpen(false)} />
      )}
    </div>
  );
}

/* ── Toolbar button ── */
function ToolBtn({ active, onClick, title, children }: {
  active?: boolean; onClick: () => void; title: string; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "h-7 w-7 flex items-center justify-center rounded-md transition-colors",
        active
          ? "bg-accent/15 text-accent"
          : "text-muted-foreground/60 hover:text-foreground hover:bg-muted/30"
      )}
    >
      {children}
    </button>
  );
}
