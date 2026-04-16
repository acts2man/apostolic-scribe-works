import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  BookOpen, ZoomIn, ZoomOut, Maximize2, Minimize2,
  ChevronUp, ChevronDown, List, X, Check, ArrowLeft,
  Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, Heading3,
  AlignLeft, AlignCenter, AlignRight, ListOrdered, Undo2, Redo2,
  Highlighter, FileText, Edit3, Eye, Minus, Plus, Save, Mic
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import MicButton from "@/components/ui/MicButton";
import SECTION_ICONS from "@/components/icons/SectionIcons";
import type { DraftSection } from "@/components/sermon-builder/workspace/DraftCanvas";

const SECTION_HEADINGS: Record<string, string> = {
  scripture: "Scripture",
  context: "Setting",
  tension: "Tension",
  revelation: "Revelation",
  application: "Application",
  propheticBuild: "Prophetic Build",
  altarCall: "Altar Call",
  apostolicInsight: "Apostolic Insight",
  extraNotes: "Notes",
};

type ViewMode = "manuscript" | "preach";

/** Convert sections to a single HTML document for the TipTap editor */
function sectionsToHTML(sections: DraftSection[], title: string, anchorStatement: string): string {
  let html = "";
  if (title) html += `<h1>${title}</h1>`;
  if (anchorStatement) html += `<p><em>"${anchorStatement}"</em></p><hr/>`;

  const visible = sections.filter(s => s.visible && !s.suppressed && s.content.trim());
  for (const section of visible) {
    const heading = SECTION_HEADINGS[section.id] || section.label;
    html += `<h2>${heading}</h2>`;
    // Convert newlines to paragraphs
    const paragraphs = section.content.split(/\n\n+/).filter(Boolean);
    for (const p of paragraphs) {
      const lines = p.split(/\n/).join("<br/>");
      html += `<p>${lines}</p>`;
    }
  }
  return html;
}

const ZOOM_LEVELS = [85, 100, 115, 130, 150];

export default function ManuscriptWorkspace() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [anchorStatement, setAnchorStatement] = useState("");
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("manuscript");
  const [zoomIndex, setZoomIndex] = useState(1); // default 100%
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const [saved, setSaved] = useState(true);

  const zoom = ZOOM_LEVELS[zoomIndex];
  const fontSize = zoom / 100;

  // Load data from sessionStorage on mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("manuscript_workspace_data");
      if (!raw) { navigate("/sermons"); return; }
      const data = JSON.parse(raw);
      setTitle(data.title || "Untitled Message");
      setTitleDraft(data.title || "Untitled Message");
      setAnchorStatement(data.anchorStatement || "");
      setSections(data.sections || []);
      if (data.mode === "preach") setViewMode("preach");
    } catch {
      navigate("/sermons");
    }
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
      setSaved(false);
    },
  });

  // Set content once sections are loaded
  useEffect(() => {
    if (editor && sections.length > 0) {
      const html = sectionsToHTML(sections, title, anchorStatement);
      if (html && editor.getHTML() !== html) {
        editor.commands.setContent(html, { emitUpdate: false });
      }
    }
  }, [sections, title, anchorStatement, editor]);

  // Save changes back to sessionStorage
  const syncBack = useCallback(() => {
    const data = { title, anchorStatement, sections, mode: viewMode };
    sessionStorage.setItem("manuscript_workspace_data", JSON.stringify(data));
    setSaved(true);
  }, [title, anchorStatement, sections, viewMode]);

  const handleBack = () => {
    syncBack();
    sessionStorage.setItem("manuscript_workspace_return", "true");
    navigate("/sermons");
  };

  const handleSave = () => {
    syncBack();
  };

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

  // Section nav for preach mode
  const visibleSections = sections.filter(s => s.visible && !s.suppressed && s.content.trim());

  const isManuscript = viewMode === "manuscript";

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
    <div className="fixed inset-0 z-50 bg-[hsl(var(--manuscript-bg,40_6%_96%))] dark:bg-[hsl(0_0%_8%)] flex flex-col">
      {/* ═══ TOP WORKSPACE BAR ═══ */}
      {!focusMode && (
        <header className="flex items-center justify-between px-4 md:px-6 py-2 border-b border-border/20 bg-card/60 backdrop-blur-md shrink-0">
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
                onClick={() => { if (isManuscript) { setTitleDraft(title); setEditingTitle(true); } }}
                className="group flex items-center gap-1.5 min-w-0"
              >
                <FileText className="h-3.5 w-3.5 text-accent/50 shrink-0" />
                <span className="text-sm font-display font-semibold text-foreground truncate max-w-[240px]">{title}</span>
                {isManuscript && <Edit3 className="h-3 w-3 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />}
              </button>
            )}
          </div>

          {/* Center: mode toggle */}
          <div className="hidden md:flex items-center rounded-lg bg-card/50 border border-border/15 p-0.5">
            <button
              onClick={() => setViewMode("manuscript")}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all",
                isManuscript
                  ? "bg-accent/10 text-accent border border-accent/15 shadow-sm"
                  : "text-muted-foreground/60 hover:text-foreground border border-transparent"
              )}
            >
              <Edit3 className="h-3 w-3" /> Manuscript
            </button>
            <button
              onClick={() => setViewMode("preach")}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all",
                !isManuscript
                  ? "bg-accent/10 text-accent border border-accent/15 shadow-sm"
                  : "text-muted-foreground/60 hover:text-foreground border border-transparent"
              )}
            >
              <BookOpen className="h-3 w-3" /> Preach
            </button>
          </div>

          {/* Right: controls */}
          <div className="flex items-center gap-1.5">
            {/* Save */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSave}
              className={cn("h-8 gap-1.5 text-xs", saved ? "text-muted-foreground/40" : "text-accent")}
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{saved ? "Saved" : "Save"}</span>
            </Button>

            <div className="w-px h-4 bg-border/15" />

            {/* Undo / Redo */}
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().undo().run()} className="h-7 w-7 p-0">
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => editor.chain().focus().redo().run()} className="h-7 w-7 p-0">
              <Redo2 className="h-3.5 w-3.5" />
            </Button>

            <div className="w-px h-4 bg-border/15" />

            {/* Zoom */}
            <Button variant="ghost" size="sm" onClick={zoomOut} disabled={zoomIndex === 0} className="h-7 w-7 p-0 disabled:opacity-20">
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="text-[10px] text-muted-foreground/60 w-9 text-center font-mono select-none">{zoom}%</span>
            <Button variant="ghost" size="sm" onClick={zoomIn} disabled={zoomIndex === ZOOM_LEVELS.length - 1} className="h-7 w-7 p-0 disabled:opacity-20">
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>

            <div className="w-px h-4 bg-border/15" />

            {/* Dictation */}
            {isManuscript && (
              <MicButton onTranscript={handleTranscript} size="sm" className="h-7 w-7 p-0" />
            )}

            {/* Focus Mode */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFocusMode(f => !f)}
              className={cn("h-7 w-7 p-0", focusMode && "text-accent")}
              title="Focus mode"
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>

            {/* Fullscreen */}
            <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="h-7 w-7 p-0">
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </header>
      )}

      {/* ═══ RICH EDITOR TOOLBAR ═══ */}
      {isManuscript && !focusMode && (
        <div className="flex flex-wrap items-center gap-0.5 px-4 md:px-6 py-1.5 border-b border-border/15 bg-card/30 shrink-0">
          {/* Text formatting */}
          <ToolBtn
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="Bold (⌘B)"
          >
            <Bold className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="Italic (⌘I)"
          >
            <Italic className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            title="Underline (⌘U)"
          >
            <UnderlineIcon className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive("highlight")}
            onClick={() => editor.chain().focus().toggleHighlight().run()}
            title="Highlight"
          >
            <Highlighter className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          {/* Headings */}
          <ToolBtn
            active={editor.isActive("heading", { level: 1 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            title="Title"
          >
            <Heading1 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive("heading", { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            title="Section Heading"
          >
            <Heading2 className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive("heading", { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            title="Sub-Heading"
          >
            <Heading3 className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          {/* Alignment */}
          <ToolBtn
            active={editor.isActive({ textAlign: "left" })}
            onClick={() => editor.chain().focus().setTextAlign("left").run()}
            title="Align Left"
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive({ textAlign: "center" })}
            onClick={() => editor.chain().focus().setTextAlign("center").run()}
            title="Align Center"
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive({ textAlign: "right" })}
            onClick={() => editor.chain().focus().setTextAlign("right").run()}
            title="Align Right"
          >
            <AlignRight className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          {/* Lists */}
          <ToolBtn
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            title="Bullet List"
          >
            <List className="h-3.5 w-3.5" />
          </ToolBtn>
          <ToolBtn
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            title="Numbered List"
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </ToolBtn>

          <Separator orientation="vertical" className="h-5 mx-1.5" />

          {/* Horizontal rule (section break) */}
          <ToolBtn
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            title="Section Break"
          >
            <Minus className="h-3.5 w-3.5" />
          </ToolBtn>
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
        <div
          className={cn(
            "mx-auto transition-all duration-300",
            focusMode ? "py-16 md:py-24" : "py-10 md:py-14",
            isManuscript
              ? "max-w-[780px] px-6 md:px-10"
              : "max-w-[680px] px-6 md:px-10"
          )}
        >
          {/* The "page" surface — gives the Word-document feeling */}
          <div
            className={cn(
              "manuscript-page rounded-xl min-h-[85vh] transition-all duration-300",
              isManuscript
                ? "bg-[hsl(0_0%_100%)] dark:bg-[hsl(0_0%_6.5%)] border border-border/20 px-12 md:px-20 py-14 md:py-20"
                : "bg-transparent px-6 md:px-10 py-10 md:py-14"
            )}
            style={{
              fontSize: `${fontSize}rem`,
              lineHeight: isManuscript ? "1.95" : "2.15",
              boxShadow: isManuscript
                ? "0 1px 3px hsl(0 0% 0% / 0.04), 0 4px 20px hsl(0 0% 0% / 0.06), 0 12px 48px hsl(0 0% 0% / 0.04)"
                : "none",
            }}
          >
            {isManuscript ? (
              /* ── MANUSCRIPT MODE: Rich TipTap editor ── */
              <div className="manuscript-editor-content">
                <EditorContent editor={editor} />
              </div>
            ) : (
              /* ── PREACH MODE: Clean read-only view ── */
              <div className="space-y-8">
                {/* Title Block */}
                <div className="text-center space-y-3 pb-8 border-b border-border/12">
                  <h1
                    className="font-display font-bold text-foreground tracking-tight"
                    style={{ fontSize: `${fontSize * 1.8}rem`, lineHeight: "1.2" }}
                  >
                    {title || "Untitled Message"}
                  </h1>
                  {anchorStatement && (
                    <p className="text-accent italic font-medium font-display" style={{ fontSize: `${fontSize * 0.85}rem` }}>
                      "{anchorStatement}"
                    </p>
                  )}
                </div>

                {visibleSections.length === 0 && (
                  <div className="text-center py-16">
                    <BookOpen className="h-10 w-10 text-muted-foreground/20 mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground/50">No content yet. Return to the builder to craft your message.</p>
                  </div>
                )}

                {visibleSections.map((section, idx) => {
                  const heading = SECTION_HEADINGS[section.id] || section.label;
                  const isAltar = section.id === "altarCall";
                  const isScripture = section.id === "scripture";

                  return (
                    <div
                      key={section.id}
                      className={cn(
                        "space-y-3 transition-all duration-300",
                        isAltar && "border-t border-accent/20 pt-8",
                      )}
                    >
                      <h2
                        className={cn(
                          "font-display font-bold tracking-tight",
                          isAltar ? "text-accent" : "text-foreground"
                        )}
                        style={{ fontSize: `${fontSize * 1.3}rem`, lineHeight: "1.3" }}
                      >
                        {heading}
                      </h2>
                      <div
                        className={cn(
                          "text-foreground/85 whitespace-pre-line",
                          isScripture && "italic text-accent/80"
                        )}
                      >
                        {section.content}
                      </div>
                    </div>
                  );
                })}

                <div className="h-24" />
              </div>
            )}
          </div>
        </div>
      </div>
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
