import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, ZoomIn, ZoomOut, Maximize2, Minimize2,
  ChevronUp, ChevronDown, List, X, Check, ArrowLeft,
  Bold, Italic, Underline as UnderlineIcon, Heading2,
  AlignLeft, AlignCenter, ListOrdered, Undo2, Redo2,
  Type, FileText, Eye, Edit3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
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

export default function ManuscriptWorkspace() {
  const navigate = useNavigate();

  // Retrieve sermon state from sessionStorage (set by SermonBuilder before navigating)
  const [title, setTitle] = useState("");
  const [anchorStatement, setAnchorStatement] = useState("");
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("manuscript");
  const [fontSize, setFontSize] = useState(1.2);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [completedSections, setCompletedSections] = useState<Set<number>>(new Set());
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Map<number, HTMLDivElement>>(new Map());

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

  // Save changes back to sessionStorage so SermonBuilder can read them on return
  const syncBack = useCallback(() => {
    const data = { title, anchorStatement, sections, mode: viewMode };
    sessionStorage.setItem("manuscript_workspace_data", JSON.stringify(data));
  }, [title, anchorStatement, sections, viewMode]);

  useEffect(() => { syncBack(); }, [syncBack]);

  const visibleSections = sections.filter(s => s.visible && !s.suppressed && s.content.trim());

  const zoomIn = () => setFontSize(prev => Math.min(prev + 0.1, 2.5));
  const zoomOut = () => setFontSize(prev => Math.max(prev - 0.1, 0.85));

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Scroll tracking
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const onScroll = () => {
      const containerTop = container.getBoundingClientRect().top;
      let closest = 0;
      let closestDist = Infinity;
      sectionRefs.current.forEach((el, idx) => {
        const dist = Math.abs(el.getBoundingClientRect().top - containerTop - 100);
        if (dist < closestDist) { closestDist = dist; closest = idx; }
      });
      setActiveIdx(closest);
    };
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => container.removeEventListener("scroll", onScroll);
  }, [visibleSections.length]);

  const jumpTo = useCallback((idx: number) => {
    const el = sectionRefs.current.get(idx);
    if (el && scrollRef.current) {
      const containerTop = scrollRef.current.getBoundingClientRect().top;
      const elTop = el.getBoundingClientRect().top;
      const offset = scrollRef.current.scrollTop + (elTop - containerTop) - 80;
      scrollRef.current.scrollTo({ top: offset, behavior: "smooth" });
    }
    setNavOpen(false);
  }, []);

  const jumpNext = useCallback(() => {
    if (activeIdx < visibleSections.length - 1) jumpTo(activeIdx + 1);
  }, [activeIdx, visibleSections.length, jumpTo]);

  const jumpPrev = useCallback(() => {
    if (activeIdx > 0) jumpTo(activeIdx - 1);
  }, [activeIdx, jumpTo]);

  const toggleCompleted = useCallback((idx: number) => {
    setCompletedSections(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  }, []);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editingSection || editingTitle) return;
      if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); jumpNext(); }
      if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); jumpPrev(); }
      if (e.key === "Escape") { setNavOpen(false); setEditingSection(null); }
      if (e.key === "n" || e.key === "N") setNavOpen(o => !o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jumpNext, jumpPrev, editingSection, editingTitle]);

  const handleBack = () => {
    syncBack();
    // Store a flag so SermonBuilder knows to read updated sections
    sessionStorage.setItem("manuscript_workspace_return", "true");
    navigate("/sermons");
  };

  const updateSectionContent = (id: string, content: string) => {
    setSections(prev => prev.map(s => s.id === id ? { ...s, content } : s));
  };

  const progress = visibleSections.length > 0
    ? Math.round(((activeIdx + 1) / visibleSections.length) * 100)
    : 0;

  const currentHeading = visibleSections[activeIdx]
    ? SECTION_HEADINGS[visibleSections[activeIdx].id] || visibleSections[activeIdx].label
    : "";

  const isManuscript = viewMode === "manuscript";

  return (
    <div className="fixed inset-0 z-50 bg-[hsl(var(--background))] flex flex-col">
      {/* ═══ TOP BAR ═══ */}
      <header className="flex items-center justify-between px-4 md:px-6 py-2.5 border-b border-border/15 bg-card/30 backdrop-blur-md shrink-0">
        {/* Left: Back + Title */}
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={handleBack} className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground shrink-0">
            <ArrowLeft className="h-3.5 w-3.5" /> Builder
          </Button>
          <div className="w-px h-5 bg-border/15 shrink-0" />

          {editingTitle && isManuscript ? (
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
        <div className="flex items-center gap-1">
          {/* Section progress */}
          <div className="hidden lg:flex items-center gap-2 mr-2">
            <span className="text-[10px] text-muted-foreground/40 font-mono">{activeIdx + 1}/{visibleSections.length}</span>
            <div className="w-16 h-1 bg-border/15 rounded-full overflow-hidden">
              <div className="h-full bg-accent/50 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-[10px] text-accent/60 font-display font-medium truncate max-w-[100px]">{currentHeading}</span>
          </div>

          <Button variant="ghost" size="sm" onClick={() => setNavOpen(o => !o)} className={cn("h-7 w-7 p-0", navOpen && "text-accent")}>
            <List className="h-3.5 w-3.5" />
          </Button>
          <div className="w-px h-4 bg-border/15" />
          <Button variant="ghost" size="sm" onClick={jumpPrev} disabled={activeIdx === 0} className="h-7 w-7 p-0 disabled:opacity-20">
            <ChevronUp className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="sm" onClick={jumpNext} disabled={activeIdx >= visibleSections.length - 1} className="h-7 w-7 p-0 disabled:opacity-20">
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>
          <div className="w-px h-4 bg-border/15" />
          <Button variant="ghost" size="sm" onClick={zoomOut} className="h-7 w-7 p-0"><ZoomOut className="h-3.5 w-3.5" /></Button>
          <span className="text-[10px] text-muted-foreground/50 w-9 text-center font-mono">{Math.round(fontSize * 100)}%</span>
          <Button variant="ghost" size="sm" onClick={zoomIn} className="h-7 w-7 p-0"><ZoomIn className="h-3.5 w-3.5" /></Button>
          <div className="w-px h-4 bg-border/15" />
          <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="h-7 w-7 p-0">
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </header>

      {/* ═══ MANUSCRIPT TOOLBAR (only in manuscript mode) ═══ */}
      {isManuscript && (
        <div className="flex items-center gap-0.5 px-4 md:px-6 py-1.5 border-b border-border/10 bg-card/15 shrink-0">
          <ToolbarButton icon={Undo2} title="Undo" disabled />
          <ToolbarButton icon={Redo2} title="Redo" disabled />
          <div className="w-px h-4 bg-border/10 mx-1" />
          <ToolbarButton icon={Bold} title="Bold" disabled />
          <ToolbarButton icon={Italic} title="Italic" disabled />
          <ToolbarButton icon={UnderlineIcon} title="Underline" disabled />
          <div className="w-px h-4 bg-border/10 mx-1" />
          <ToolbarButton icon={Heading2} title="Heading" disabled />
          <ToolbarButton icon={AlignLeft} title="Align left" disabled />
          <ToolbarButton icon={AlignCenter} title="Center" disabled />
          <div className="w-px h-4 bg-border/10 mx-1" />
          <ToolbarButton icon={ListOrdered} title="Numbered list" disabled />
          <ToolbarButton icon={List} title="Bullet list" disabled />
          <div className="w-px h-4 bg-border/10 mx-1" />
          <ToolbarButton icon={Type} title="Font size" disabled />
        </div>
      )}

      {/* ═══ SECTION NAVIGATOR PANEL ═══ */}
      {navOpen && (
        <div className="absolute top-[52px] right-4 z-40 w-72 bg-card/95 backdrop-blur-xl border border-border/20 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/10">
            <span className="text-[10px] font-display font-semibold text-muted-foreground/60 uppercase tracking-[0.15em]">Sermon Sections</span>
            <Button variant="ghost" size="sm" onClick={() => setNavOpen(false)} className="h-6 w-6 p-0 text-muted-foreground/40">
              <X className="h-3 w-3" />
            </Button>
          </div>
          <div className="py-1 max-h-[400px] overflow-y-auto">
            {visibleSections.map((section, idx) => {
              const heading = SECTION_HEADINGS[section.id] || section.label;
              const isActive = idx === activeIdx;
              const isDone = completedSections.has(idx);
              const SIcon = SECTION_ICONS[section.id as keyof typeof SECTION_ICONS];

              return (
                <button
                  key={section.id}
                  onClick={() => jumpTo(idx)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-4 py-2.5 text-left transition-colors",
                    isActive ? "bg-accent/10 text-accent" : "text-muted-foreground hover:bg-card hover:text-foreground",
                    isDone && !isActive && "text-muted-foreground/40"
                  )}
                >
                  <span className={cn("shrink-0 w-1.5 h-1.5 rounded-full", isActive ? "bg-accent" : isDone ? "bg-accent/30" : "bg-border/30")} />
                  {SIcon && <SIcon className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-accent" : "text-muted-foreground/40")} />}
                  <span className={cn("truncate font-display text-xs font-medium", isDone && !isActive && "line-through")}>{heading}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleCompleted(idx); }}
                    className={cn(
                      "ml-auto shrink-0 h-5 w-5 rounded-md flex items-center justify-center transition-colors",
                      isDone ? "bg-accent/20 text-accent" : "bg-transparent text-muted-foreground/20 hover:text-muted-foreground/50"
                    )}
                  >
                    <Check className="h-3 w-3" />
                  </button>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ DOCUMENT CANVAS ═══ */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-[hsl(var(--background))]" ref={scrollRef}>
        {/* Page surface */}
        <div className={cn(
          "mx-auto py-12 md:py-16",
          isManuscript
            ? "max-w-[760px] px-8 md:px-16"
            : "max-w-[680px] px-8 md:px-12"
        )}>
          {/* Document page card — gives the Word-style feeling */}
          <div className={cn(
            "rounded-xl min-h-[80vh]",
            isManuscript
              ? "bg-card/30 border border-border/10 shadow-lg shadow-black/5 px-10 md:px-16 py-12 md:py-16"
              : "px-4 md:px-8 py-8"
          )}>
            <div className="space-y-10" style={{ fontSize: `${fontSize}rem`, lineHeight: isManuscript ? "1.9" : "2.1" }}>
              {/* Title Block */}
              <div className={cn(
                "space-y-3 pb-8 border-b border-border/12",
                !isManuscript && "text-center"
              )}>
                {editingTitle && isManuscript ? null : (
                  <h1
                    className={cn(
                      "font-display font-bold text-foreground tracking-tight",
                      isManuscript && "cursor-text"
                    )}
                    style={{ fontSize: `${fontSize * 1.8}rem`, lineHeight: "1.2" }}
                    onClick={() => { if (isManuscript) { setTitleDraft(title); setEditingTitle(true); } }}
                  >
                    {title || "Untitled Message"}
                  </h1>
                )}
                {editingTitle && isManuscript && (
                  <Input
                    value={titleDraft}
                    onChange={e => setTitleDraft(e.target.value)}
                    className="text-2xl font-display font-bold bg-transparent border-accent/20 text-foreground h-auto py-2 tracking-tight"
                    style={{ fontSize: `${fontSize * 1.8}rem` }}
                    autoFocus
                    onKeyDown={e => {
                      if (e.key === "Enter") { setTitle(titleDraft); setEditingTitle(false); }
                      if (e.key === "Escape") { setTitleDraft(title); setEditingTitle(false); }
                    }}
                    onBlur={() => { setTitle(titleDraft); setEditingTitle(false); }}
                  />
                )}
                {anchorStatement && (
                  <p className="text-accent italic font-medium font-display" style={{ fontSize: `${fontSize * 0.85}rem` }}>
                    "{anchorStatement}"
                  </p>
                )}
              </div>

              {/* Empty state */}
              {visibleSections.length === 0 && (
                <div className="text-center py-20">
                  <BookOpen className="h-10 w-10 text-muted-foreground/20 mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground/50">No content yet. Return to the builder to craft your message.</p>
                </div>
              )}

              {/* Sections */}
              {visibleSections.map((section, idx) => {
                const heading = SECTION_HEADINGS[section.id] || section.label;
                const isAltar = section.id === "altarCall";
                const isScripture = section.id === "scripture";
                const isActive = idx === activeIdx;
                const isEditing = editingSection === section.id && isManuscript;
                const SIcon = SECTION_ICONS[section.id as keyof typeof SECTION_ICONS];

                return (
                  <div
                    key={section.id}
                    ref={el => { if (el) sectionRefs.current.set(idx, el); else sectionRefs.current.delete(idx); }}
                    className={cn(
                      "space-y-3 transition-all duration-300",
                      isAltar && "border-t border-accent/20 pt-8",
                      idx > 0 && !isAltar && "pt-2",
                      !isManuscript && !isActive && "opacity-70"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {SIcon && <SIcon className={cn("h-4 w-4 shrink-0", isAltar ? "text-accent" : "text-accent/40")} />}
                      <h2
                        className={cn("font-display font-bold tracking-tight", isAltar ? "text-accent" : "text-foreground")}
                        style={{ fontSize: `${fontSize * 1.3}rem`, lineHeight: "1.3" }}
                      >
                        {heading}
                      </h2>
                      {isManuscript && !isEditing && (
                        <button
                          onClick={() => setEditingSection(section.id)}
                          className="opacity-0 group-hover:opacity-100 hover:opacity-100 focus:opacity-100 ml-auto p-1 hover:bg-accent/5 rounded transition-all"
                          title="Edit section"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-muted-foreground/40" />
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <Textarea
                          value={section.content}
                          onChange={e => updateSectionContent(section.id, e.target.value)}
                          className="min-h-[200px] bg-transparent border-accent/15 text-foreground/90 leading-relaxed resize-y"
                          style={{ fontSize: `${fontSize}rem`, lineHeight: isManuscript ? "1.9" : "2.1" }}
                          autoFocus
                        />
                        <div className="flex justify-end">
                          <Button size="sm" variant="ghost" onClick={() => setEditingSection(null)} className="text-xs text-accent gap-1">
                            <Check className="h-3 w-3" /> Done
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={cn(
                          "text-foreground/85 whitespace-pre-line",
                          isScripture && "italic text-accent/80",
                          isManuscript && "cursor-text hover:bg-accent/[0.02] rounded-lg px-2 -mx-2 py-1 transition-colors"
                        )}
                        onClick={() => { if (isManuscript) setEditingSection(section.id); }}
                      >
                        {section.content}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="h-32" />
            </div>
          </div>
        </div>
      </div>

      {/* ═══ FLOATING PROGRESS RAIL (left, preach mode only) ═══ */}
      {!isManuscript && visibleSections.length > 1 && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 hidden md:flex flex-col items-center gap-1.5 z-20">
          {visibleSections.map((_, idx) => (
            <button
              key={idx}
              onClick={() => jumpTo(idx)}
              className={cn(
                "w-1.5 rounded-full transition-all duration-300",
                idx === activeIdx ? "h-5 bg-accent" : completedSections.has(idx) ? "h-2 bg-accent/30" : "h-2 bg-border/20 hover:bg-border/40"
              )}
              title={SECTION_HEADINGS[visibleSections[idx]?.id] || ""}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* Toolbar button helper */
function ToolbarButton({ icon: Icon, title, disabled, active, onClick }: {
  icon: typeof Bold; title: string; disabled?: boolean; active?: boolean; onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "h-7 w-7 flex items-center justify-center rounded-md transition-colors",
        active ? "bg-accent/15 text-accent" : "text-muted-foreground/50 hover:text-foreground hover:bg-muted/20",
        disabled && "opacity-30 cursor-not-allowed"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}
