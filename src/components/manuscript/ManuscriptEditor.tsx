import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  ArrowLeft, BookOpen, Maximize, Minimize, Monitor, X,
  Highlighter, AlignLeft, AlignCenter, AlignRight, List, ListOrdered,
  SeparatorHorizontal, Undo2, Redo2, Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";
import MicButton from "@/components/ui/MicButton";
import PulpitMode from "@/components/manuscript/PulpitMode";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";
import { useVisualViewportBox } from "@/components/manuscript/useVisualViewportBox";
import "@/styles/app/preach.css";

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

export interface ManuscriptEditorProps {
  /** The sermon row id whose manuscript is being edited. null → no DB persistence. */
  sermonId: string | null;
  initialTitle: string;
  initialAnchorStatement: string;
  initialSections: DraftSection[];
  /** Exit the editor. Overlay mode closes the overlay; standalone mode navigates away. */
  onClose: () => void;
  /** Mirror the latest extracted manuscript back to the host after every sync so the
   *  host's in-memory state (e.g. the Builder's draft canvas / outline) stays current
   *  without a DB refetch. Omitted in standalone mode (no host to update). */
  onPersistLocal?: (data: { title: string; anchorStatement: string; sections: DraftSection[] }) => void;
}

/**
 * The Preach rich-text editor. This is the ONE shared editing + save + extraction
 * path used by both entry modes:
 *   - Overlay mode (SermonBuilder): rendered in place, `onClose` closes the overlay,
 *     `onPersistLocal` mirrors edits back into the Builder. Nothing unmounts the
 *     Builder or CoachPanel, so the save race (Bug A) and the conversation loss
 *     (Bug B) can't occur.
 *   - Standalone mode (ManuscriptWorkspace route, opened from Notes): the wrapper
 *     reads sessionStorage, resolves props, and passes `onClose` = navigate back.
 * Only entry (props vs sessionStorage) and exit (onClose target) differ; everything
 * in between — extraction, DB persistence, the destroyed-editor guard — is here.
 */
export default function ManuscriptEditor({
  sermonId,
  initialTitle,
  initialAnchorStatement,
  initialSections,
  onClose,
  onPersistLocal,
}: ManuscriptEditorProps) {
  const { user } = useAuth();

  const [title, setTitle] = useState(initialTitle || "Untitled Message");
  const [anchorStatement, setAnchorStatement] = useState(initialAnchorStatement || "");
  const [sections, setSections] = useState<DraftSection[]>(initialSections || []);
  const [zoomIndex, setZoomIndex] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(initialTitle || "Untitled Message");
  const [focusMode, setFocusMode] = useState(false);
  // Save state must reflect what actually happened, not intent:
  //  - "saved"   → confirmed written to the sermons DB row
  //  - "local"   → only in the host's memory (no DB id / no auth); NOT a real save
  //  - "unsaved" → edits made since the last successful save
  const [saveState, setSaveState] = useState<"saved" | "local" | "unsaved">("saved");
  const [isPersisting, setIsPersisting] = useState(false);
  // Pulpit Mode: a self-contained voice-follow teleprompter overlay. We snapshot
  // the editor's HTML on open so the overlay never reaches back into the editor.
  const [pulpitOpen, setPulpitOpen] = useState(false);
  const [pulpitHtml, setPulpitHtml] = useState("");

  const zoom = ZOOM_LEVELS[zoomIndex];
  const fontSize = zoom / 100;

  // The layer's root, so it can stay above the on-screen keyboard on phones.
  const rootRef = useRef<HTMLDivElement>(null);
  // Escape cancels a rename; the blur that follows must not then keep it.
  const titleCancelledRef = useRef(false);
  // The dictation button sits at the end of the toolbar, which scrolls sideways on a
  // phone. When it opens into the recorder (it grows), bring the whole of it into view.
  const micRef = useRef<HTMLSpanElement>(null);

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
        class: "manuscript-tiptap mx-nbody mx-pdoc mos-preach-doc",
      },
    },
    onUpdate: () => {
      setSaveState("unsaved");
    },
  });

  // Seed the editor once it's ready. Props arrive synchronously at mount (overlay)
  // or are resolved before this component renders (standalone), so a single seed is
  // enough; a ref guards against re-seeding and clobbering live edits.
  const seededRef = useRef(false);
  useEffect(() => {
    if (editor && !seededRef.current && sections.length > 0) {
      seededRef.current = true;
      const html = sectionsToHTML(sections, title, anchorStatement);
      if (html) {
        editor.commands.setContent(html, { emitUpdate: false });
      }
    }
  }, [editor, sections, title, anchorStatement]);

  // Convert the editor HTML back into the sections structure so edits persist.
  // CRITICAL: We preserve the inner HTML of each section (bold/italic/underline/
  // highlight/headings/lists) — never strip to plain text. The plain `content`
  // is derived as a fallback for AI engines and the outline summary.
  //
  // Change 3 — Returns null (caller must skip the write) when the editor is gone or
  // reads empty while sections are known to exist. A teardown-time read once
  // returned an empty document, which this extractor interpreted as every <h2>
  // heading having been removed, and it wrote that wholesale-suppressed payload over
  // a good save (Bug A). Never persist a section-suppression derived from an empty
  // editor read.
  const extractSectionsFromEditor = useCallback((): { newTitle: string; newAnchor: string; newSections: DraftSection[] } | null => {
    if (!editor || editor.isDestroyed) return null;
    const html = editor.getHTML();
    const editorIsEmpty = !html || html === "<p></p>" || editor.getText().trim() === "";
    const sectionsHaveContent = sections.some(s => (s.contentHtml || s.content || "").trim().length > 0);
    // Empty read while we still hold real content → suspect (destroyed/tearing-down
    // editor). Abort rather than write an all-suppressed payload over a good save.
    if (editorIsEmpty && sectionsHaveContent) return null;

    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
    const root = doc.body.firstChild as HTMLElement | null;
    if (!root) return null;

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

  // The single shared save path. Extracts the editor content, mirrors it back to the
  // host (onPersistLocal), and persists to the sermons table when a DB id exists.
  const syncBack = useCallback(async (opts?: { showToast?: boolean }): Promise<boolean> => {
    const extracted = extractSectionsFromEditor();
    if (!extracted) {
      // Change 3 guard tripped (destroyed/empty editor) — skip the write entirely so
      // we never clobber a good save with an empty, all-suppressed payload.
      return true;
    }
    const { newTitle, newAnchor, newSections } = extracted;
    setTitle(newTitle);
    setAnchorStatement(newAnchor);
    setSections(newSections);
    // Mirror the freshly-extracted manuscript back to the host in memory.
    onPersistLocal?.({ title: newTitle, anchorStatement: newAnchor, sections: newSections });

    if (sermonId && user) {
      setIsPersisting(true);
      try {
        const { data: row, error: readError } = await supabase
          .from("sermons")
          .select("content")
          .eq("id", sermonId)
          .eq("user_id", user.id)
          .maybeSingle();
        // The rest of the message is merged from this read. Writing without it would
        // replace the whole message with the manuscript alone.
        if (readError) {
          console.error("[Manuscript] could not read the message before saving:", readError);
          if (opts?.showToast) toast.error("Could not save changes. Please try again.");
          return false;
        }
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
        // save and the UI would falsely report "Saved" (Bug 1c — kept).
        const { data: updatedRows, error } = await supabase
          .from("sermons")
          .update({ title: newTitle || "Untitled Message", content: merged as any })
          .eq("id", sermonId)
          .eq("user_id", user.id)
          .select("id");
        if (error) {
          console.error("[Manuscript] save failed:", error);
          if (opts?.showToast) toast.error("Could not save changes. Please try again.");
          return false;
        }
        if (!updatedRows || updatedRows.length === 0) {
          console.error("[Manuscript] save matched 0 rows — nothing persisted (stale id or RLS).");
          if (opts?.showToast) toast.error("Could not save changes. Please try again.");
          return false;
        }
        if (opts?.showToast) toast.success("Manuscript saved");
        setSaveState("saved");
      } finally {
        setIsPersisting(false);
      }
    } else {
      // No DB id (or no auth): edits live only in the host's memory (mirrored above).
      if (opts?.showToast) {
        toast.info("Saved locally — open from a saved sermon to persist across refreshes.");
      }
      setSaveState("local");
    }
    return true;
  }, [extractSectionsFromEditor, sermonId, user, onPersistLocal]);

  const handleBack = async () => {
    // Persist before exiting. Now that neither the Builder nor this editor is torn
    // down by navigation, this is a clean awaited save with no unmount race (Bug A).
    let saved = false;
    try {
      saved = await syncBack();
    } catch (e) {
      console.error("[Manuscript] save on close failed:", e);
    }
    // The Builder holds its own copy (onPersistLocal) and keeps saving it. Opened on its
    // own, this page is the only place the edits are: stay here until they are stored.
    if (!saved && !onPersistLocal) {
      toast.error("Your changes have not been saved yet. They are still here: check your connection, then try again.");
      return;
    }
    onClose();
  };

  const handleSave = useCallback(() => {
    void syncBack({ showToast: true });
  }, [syncBack]);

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

  useVisualViewportBox(rootRef, !!editor);

  useEffect(() => {
    const el = micRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let last = el.offsetWidth;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth;
      if (w > last + 8) el.scrollIntoView({ block: "nearest", inline: "end" });
      last = w;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [editor]);

  // Which toolbar buttons read as pressed. TipTap 3 no longer re-renders the host on
  // every transaction, so the pressed states are subscribed to here; the component
  // re-renders only when one of them actually changes (caret moved into bold text…).
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: !!e?.isActive("bold"),
      italic: !!e?.isActive("italic"),
      underline: !!e?.isActive("underline"),
      strike: !!e?.isActive("strike"),
      highlight: !!e?.isActive("highlight"),
      h1: !!e?.isActive("heading", { level: 1 }),
      h2: !!e?.isActive("heading", { level: 2 }),
      h3: !!e?.isActive("heading", { level: 3 }),
      left: !!e?.isActive({ textAlign: "left" }),
      center: !!e?.isActive({ textAlign: "center" }),
      right: !!e?.isActive({ textAlign: "right" }),
      bullet: !!e?.isActive("bulletList"),
      ordered: !!e?.isActive("orderedList"),
    }),
  });

  if (!editor || !on) return null;

  const commitTitle = () => { setTitle(titleDraft); setEditingTitle(false); };
  // Standalone mode (opened from Notes) has no host to mirror into, and goes back to Notes.
  const fromBuilder = !!onPersistLocal;
  const saveLabel = saveState === "unsaved" ? "Save" : saveState === "local" ? "Saved locally" : "Saved";

  // A full-screen layer: it is placed on <body> so it always covers the whole window —
  // rail, top bar and dock included — wherever the host happens to render it. (React
  // context and events still flow through the host exactly as before.)
  return createPortal(
    <div
      ref={rootRef}
      className={cn("mx mx-npage mx-ppage mx-enter mos-preach", focusMode && "mx-focus")}
      role="dialog"
      aria-modal="true"
      aria-label="Preach editor"
    >
      {/* ═══ BAR: back · title (rename) · save state · full screen · Pulpit ═══ */}
      <div className="mx-nbar">
        <button
          type="button"
          className="mx-bk"
          onClick={handleBack}
          aria-label={fromBuilder ? "Back to the builder" : "Back"}
        >
          <ArrowLeft strokeWidth={2} />
          <span>{fromBuilder ? "Builder" : "Back"}</span>
        </button>

        {editingTitle ? (
          <input
            className="mx-ttlin"
            value={titleDraft}
            aria-label="Message title"
            autoFocus
            onFocus={e => e.currentTarget.select()}
            onChange={e => setTitleDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") { commitTitle(); }
              if (e.key === "Escape") { titleCancelledRef.current = true; setTitleDraft(title); setEditingTitle(false); }
            }}
            onBlur={() => {
              if (titleCancelledRef.current) { titleCancelledRef.current = false; return; }
              commitTitle();
            }}
          />
        ) : (
          <button
            type="button"
            className="mx-ttl"
            title="Rename this message"
            onClick={() => { titleCancelledRef.current = false; setTitleDraft(title); setEditingTitle(true); }}
          >
            {title || "Untitled"}
          </button>
        )}

        <span className="mx-chipk"><BookOpen /><span>Preach editor</span></span>
        <span className="mx-sp" />

        <button
          type="button"
          className="mx-sv"
          data-s={saveState}
          onClick={handleSave}
          aria-busy={isPersisting || undefined}
          aria-label={saveState === "local" ? "Saved locally (not persisted)" : saveState === "unsaved" ? "Save" : "Saved"}
          title={saveState === "local" ? "Saved locally — not persisted to your account" : saveState === "unsaved" ? "Save (⌘S)" : undefined}
        >
          {saveLabel}
        </button>

        <button
          type="button"
          className="mx-ib"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
          title={isFullscreen ? "Exit full screen" : "Full screen"}
        >
          {isFullscreen ? <Minimize /> : <Maximize />}
        </button>

        <button
          type="button"
          className="mx-btn mx-lamp mx-sm"
          onClick={openPulpit}
          aria-label="Pulpit Mode"
          title="Pulpit Mode — your message follows you"
        >
          <Monitor /> Pulpit
        </button>
      </div>

      {/* ═══ FORMATTING TOOLBAR (one bar; it scrolls sideways on a phone) ═══ */}
      <div className="mx-ntools mx-wide" role="toolbar" aria-label="Formatting">
        <ToolBtn active={on.bold} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
          <b>B</b>
        </ToolBtn>
        <ToolBtn active={on.italic} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
          <span className="mos-preach-i">I</span>
        </ToolBtn>
        <ToolBtn active={on.underline} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline">
          <span className="mos-preach-u">U</span>
        </ToolBtn>
        <ToolBtn active={on.strike} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough">
          <span className="mos-preach-s">S</span>
        </ToolBtn>
        <ToolBtn active={on.highlight} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Highlight">
          <Highlighter />
        </ToolBtn>
        <i className="mx-sep" />
        <ToolBtn active={on.h1} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Title">
          H1
        </ToolBtn>
        <ToolBtn active={on.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Section heading">
          H2
        </ToolBtn>
        <ToolBtn active={on.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Sub-heading">
          H3
        </ToolBtn>
        <i className="mx-sep" />
        <ToolBtn active={on.left} onClick={() => editor.chain().focus().setTextAlign("left").run()} title="Align left">
          <AlignLeft />
        </ToolBtn>
        <ToolBtn active={on.center} onClick={() => editor.chain().focus().setTextAlign("center").run()} title="Align center">
          <AlignCenter />
        </ToolBtn>
        <ToolBtn active={on.right} onClick={() => editor.chain().focus().setTextAlign("right").run()} title="Align right">
          <AlignRight />
        </ToolBtn>
        <i className="mx-sep" />
        <ToolBtn active={on.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
          <List />
        </ToolBtn>
        <ToolBtn active={on.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list">
          <ListOrdered />
        </ToolBtn>
        <ToolBtn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Section break">
          <SeparatorHorizontal />
        </ToolBtn>
        <i className="mx-sep" />
        <ToolBtn onClick={() => editor.chain().focus().undo().run()} title="Undo">
          <Undo2 />
        </ToolBtn>
        <ToolBtn onClick={() => editor.chain().focus().redo().run()} title="Redo">
          <Redo2 />
        </ToolBtn>
        <i className="mx-sep" />
        <ToolBtn onClick={zoomOut} disabled={zoomIndex === 0} title="Smaller text">A−</ToolBtn>
        <span className="mx-zm" aria-live="polite">{zoom}%</span>
        <ToolBtn onClick={zoomIn} disabled={zoomIndex === ZOOM_LEVELS.length - 1} title="Larger text">A+</ToolBtn>
        <i className="mx-sep" />
        <ToolBtn onClick={() => setFocusMode(f => !f)} title="Focus mode">
          <Eye />
        </ToolBtn>
        <span className="mos-preach-mic" ref={micRef} title="Dictate into the manuscript">
          <MicButton onTranscript={handleTranscript} size="sm" />
        </span>
      </div>

      {/* Focus mode escape (the bar and toolbar are hidden while it is on) */}
      <button type="button" className="mx-pexit" onClick={() => setFocusMode(false)}>
        <X strokeWidth={2} /> Exit Focus
      </button>

      {/* ═══ THE PAGE ═══ */}
      <div className="mx-nscroll">
        <div className="mx-nsheet" style={{ ["--mos-preach-zoom" as string]: fontSize }}>
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* ═══ PULPIT MODE — voice-follow teleprompter overlay (self-contained) ═══ */}
      {pulpitOpen && (
        <PulpitMode html={pulpitHtml} onClose={() => setPulpitOpen(false)} />
      )}
    </div>,
    document.body,
  );
}

/* ── Toolbar button ──
 * `active` is given for the toggles (bold, headings, alignment…) and left out for
 * one-shot actions, which therefore carry no pressed state. Mouse-down is cancelled so
 * a tap on the toolbar never takes the caret (or, on a phone, the keyboard) away. */
function ToolBtn({ active, onClick, title, disabled, children }: {
  active?: boolean; onClick: () => void; title: string; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseDown={e => e.preventDefault()}
      title={title}
      aria-label={title}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
