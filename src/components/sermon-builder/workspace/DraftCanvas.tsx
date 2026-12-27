import { useState, useCallback, useEffect, useReducer } from "react";
import type { Editor } from "@tiptap/react";
import { Plus, ChevronDown, ChevronUp, Highlighter, List, ListOrdered, MoreHorizontal, PenLine, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import SectionRichEditor from "./SectionRichEditor";
import BuilderSheet from "../BuilderSheet";
import { carryEmphasis } from "@/lib/emphasis";
import { isStyled, useEmphasisStyle } from "@/hooks/useEmphasisStyle";

export interface DraftSection {
  id: string;
  label: string;
  icon: string;
  /** Plain-text representation. Always derived from contentHtml when present.
   *  Used by AI engines, regenerate prompts, and any read-only plain view. */
  content: string;
  /** Rich HTML representation. THIS IS THE DURABLE FORMATTING SOURCE OF TRUTH.
   *  Bold/italic/underline/highlight/headings/lists round-trip via this field. */
  contentHtml?: string;
  visible: boolean;
  suppressed?: boolean;
  /** Set while the preacher's own bold and highlight are on: the section's HTML without them, so they can come off again. */
  emphasis?: { before: string };
}

const ALL_SECTIONS: Omit<DraftSection, "content">[] = [
  { id: "scripture", label: "Scripture", icon: "📖", visible: true },
  { id: "opening", label: "Opening", icon: "🚪", visible: true },
  { id: "context", label: "Context", icon: "🌍", visible: true },
  { id: "tension", label: "Tension", icon: "⚡", visible: true },
  { id: "revelation", label: "Revelation", icon: "💡", visible: true },
  { id: "application", label: "Deep Application", icon: "💬", visible: true },
  { id: "propheticBuild", label: "Prophetic Build", icon: "🔥", visible: true },
  { id: "altarCall", label: "Altar Call", icon: "🙏", visible: true },
  { id: "apostolicInsight", label: "Apostolic Insight", icon: "✝", visible: true },
  { id: "extraNotes", label: "Extra Notes", icon: "📝", visible: true },
];

/** Convert plain text + light markdown into safe HTML for first-render.
 *  Supports: ## / ### headings, **bold**, *italic*, _italic_, --- divider,
 *  - / * bullet lists. Escapes all other HTML. */
function plainToHtml(plain: string): string {
  if (!plain) return "";
  // Escape HTML first
  const escaped = plain.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // Split on blank lines into logical blocks
  const blocks = escaped.split(/\n{2,}/);

  const renderInline = (text: string) =>
    text
      // Bold first so **x** wins over *x*
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      // Italic with *...* (avoid matching the inner of already-converted bold via negative lookaround-lite)
      .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>")
      // Italic with _..._
      .replace(/(^|[^_])_([^_\n]+?)_(?!_)/g, "$1<em>$2</em>");

  const html = blocks.map((raw) => {
    const block = raw.trim();
    if (!block) return "";

    // Horizontal rule: a line that is just --- or *** or ___
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(block)) {
      return "<hr/>";
    }

    // Heading lines (start of block): ## or ###
    const headingMatch = block.match(/^(#{2,6})\s+(.*)$/);
    if (headingMatch && !block.includes("\n")) {
      const level = Math.min(6, headingMatch[1].length);
      return `<h${level}>${renderInline(headingMatch[2])}</h${level}>`;
    }

    // Unordered list: all non-empty lines start with - or *
    const lines = block.split(/\n/);
    const allBullets = lines.every((l) => /^\s*[-*]\s+/.test(l));
    if (allBullets && lines.length > 0) {
      const items = lines.map((l) => `<li>${renderInline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("");
      return `<ul>${items}</ul>`;
    }

    // Ordered list: all non-empty lines start with "1. " etc.
    const allNumbered = lines.every((l) => /^\s*\d+\.\s+/.test(l));
    if (allNumbered && lines.length > 0) {
      const items = lines.map((l) => `<li>${renderInline(l.replace(/^\s*\d+\.\s+/, ""))}</li>`).join("");
      return `<ol>${items}</ol>`;
    }

    // Mixed block: each line becomes a <br/>-separated paragraph.
    // If a line is a heading, promote it; otherwise inline-format.
    const rendered = lines.map((l) => {
      const hm = l.match(/^(#{2,6})\s+(.*)$/);
      if (hm) {
        const lvl = Math.min(6, hm[1].length);
        return `</p><h${lvl}>${renderInline(hm[2])}</h${lvl}><p>`;
      }
      return renderInline(l);
    }).join("<br/>");
    // Collapse empty <p></p> that can appear when a heading sits at block start/end
    return `<p>${rendered}</p>`.replace(/<p><\/p>/g, "").replace(/<p>(<h\d>)/g, "$1").replace(/(<\/h\d>)<\/p>/g, "$1");
  });

  return html.filter(Boolean).join("");
}

/** A section's rich text: the durable HTML, or its plain content on first render. */
export const sectionHtml = (s: DraftSection): string => s.contentHtml || (s.content ? plainToHtml(s.content) : "");

/** Replace a section's words. Where the preacher's own bold and highlight are on, the lines that did not change keep them. */
export function withNewContent(s: DraftSection, content: string): DraftSection {
  const contentHtml = isStyled(s) ? carryEmphasis(s.contentHtml!, plainToHtml(content)) : "";
  return { ...s, content, contentHtml, visible: true, suppressed: false };
}

export function initSectionsFromSermon(
  sermon: GeneratedSermon | null,
  previousSections?: DraftSection[],
): DraftSection[] {
  const suppressedIds = new Set(
    (previousSections || []).filter(s => s.suppressed).map(s => s.id)
  );

  // Preserve user order if we have previous sections
  const orderedTemplate = previousSections && previousSections.length > 0
    ? previousSections.map(s => ALL_SECTIONS.find(a => a.id === s.id) || s)
    : ALL_SECTIONS;

  if (!sermon) {
    return orderedTemplate.map(s => ({
      ...s,
      content: "",
      contentHtml: "",
      visible: !suppressedIds.has(s.id),
      suppressed: suppressedIds.has(s.id),
    }));
  }

  const revelationContent = [
    sermon.revelation1 && `**${sermon.revelation1.heading}**\n${sermon.revelation1.content}`,
    sermon.revelation2 && `**${sermon.revelation2.heading}**\n${sermon.revelation2.content}`,
    sermon.revelation3 && `**${sermon.revelation3.heading}**\n${sermon.revelation3.content}`,
  ].filter(Boolean).join("\n\n");

  const apostolicContent = sermon.apostolicInsight
    ? [
        sermon.apostolicInsight.doctrinalConnections?.join("\n• "),
        sermon.apostolicInsight.emphasisPoints?.join(", "),
        sermon.apostolicInsight.preachingDirection,
      ].filter(Boolean).join("\n\n")
    : "";

  const contentMap: Record<string, string> = {
    scripture: [sermon.scriptureText, sermon.supportingScripture].filter(Boolean).join("\n"),
    opening: sermon.openingConnection || "",
    context: sermon.context || "",
    tension: sermon.tension || "",
    revelation: revelationContent,
    application: sermon.application || "",
    propheticBuild: sermon.propheticBuild || "",
    altarCall: sermon.altarCall || "",
    apostolicInsight: apostolicContent,
    extraNotes: "",
  };

  return orderedTemplate.map(s => {
    const content = contentMap[s.id] || "";
    const wasSuppressed = suppressedIds.has(s.id);
    return {
      ...s,
      content: wasSuppressed ? "" : content,
      contentHtml: wasSuppressed ? "" : plainToHtml(content),
      visible: wasSuppressed ? false : content.trim().length > 0,
      suppressed: wasSuppressed,
    };
  });
}

interface Props {
  sermon: GeneratedSermon | null;
  title: string;
  onTitleChange: (t: string) => void;
  sections: DraftSection[];
  onSectionsChange: (sections: DraftSection[]) => void;
  anchorStatement?: string;
  onAnchorChange?: (a: string) => void;
  onAskCoach?: (sectionId: string, instruction: string) => void;
  /** Pencil-button entry point: opens the Message Assistant with an auto-prompt for the targeted section. */
  onAskAssistant?: (sectionId: string) => void;
  /** When set, the matching section shows an active-edit highlight. */
  activeEditSectionId?: string | null;
  /** A freshly built message is being written onto the page. */
  isTyping?: boolean;
  /** Stop the writing-out and show the whole message at once. */
  onSkipTyping?: () => void;
}

/** What a section can be asked for from its menu, when the page wires the assistant to it. */
const COACH_ACTIONS = [
  "Make this stronger",
  "Rewrite this section",
  "Slow this down",
  "Make this more direct",
  "Build this out further",
  "Add more revelation here",
];

const nn = (i: number) => String(i + 1).padStart(2, "0");

export default function DraftCanvas({
  sermon, title, onTitleChange, sections, onSectionsChange, anchorStatement, onAskCoach, onAskAssistant, activeEditSectionId, isTyping = false, onSkipTyping,
}: Props) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(title);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  // The section editor that last took focus. The formatting bar acts on it.
  const [activeEditor, setActiveEditor] = useState<Editor | null>(null);
  // The bar shows once a section is being written in and stays until focus leaves
  // the page. It is driven from here rather than from :focus-within because the
  // bar takes room: if pressing a button on the page could make it appear, the
  // page would move under the pointer and the press would miss.
  const [formatting, setFormatting] = useState(false);
  const [, repaint] = useReducer((n: number) => n + 1, 0);

  useEffect(() => { setTitleDraft(title); }, [title]);

  // Keep the bar's pressed states in step with the caret.
  useEffect(() => {
    if (!activeEditor) return;
    const onChange = () => repaint();
    activeEditor.on("transaction", onChange);
    return () => { activeEditor.off("transaction", onChange); };
  }, [activeEditor]);

  const updateSection = useCallback((id: string, html: string, plain: string) => {
    onSectionsChange(sections.map(s => s.id === id ? { ...s, contentHtml: html, content: plain } : s));
  }, [sections, onSectionsChange]);

  const suppressSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: false, suppressed: true, content: "", contentHtml: "" } : s));
    toast(`${section?.label || "Section"} removed`, { description: "It won't return on rebuild" });
  }, [sections, onSectionsChange]);

  const restoreSection = useCallback((id: string) => {
    const section = sections.find(s => s.id === id);
    // Re-seed from the original sermon if this section was emptied during suppression.
    let reseededContent = section?.content || "";
    let reseededHtml = section?.contentHtml || "";
    const needsReseed = !reseededHtml.trim() && !reseededContent.trim() && sermon;
    if (needsReseed) {
      const revelationContent = [
        sermon.revelation1 && `**${sermon.revelation1.heading}**\n${sermon.revelation1.content}`,
        sermon.revelation2 && `**${sermon.revelation2.heading}**\n${sermon.revelation2.content}`,
        sermon.revelation3 && `**${sermon.revelation3.heading}**\n${sermon.revelation3.content}`,
      ].filter(Boolean).join("\n\n");
      const apostolicContent = sermon.apostolicInsight
        ? [
            sermon.apostolicInsight.doctrinalConnections?.join("\n• "),
            sermon.apostolicInsight.emphasisPoints?.join(", "),
            sermon.apostolicInsight.preachingDirection,
          ].filter(Boolean).join("\n\n")
        : "";
      const map: Record<string, string> = {
        scripture: [sermon.scriptureText, sermon.supportingScripture].filter(Boolean).join("\n"),
        opening: sermon.openingConnection || "",
        context: sermon.context || "",
        tension: sermon.tension || "",
        revelation: revelationContent,
        application: sermon.application || "",
        propheticBuild: sermon.propheticBuild || "",
        altarCall: sermon.altarCall || "",
        apostolicInsight: apostolicContent,
        extraNotes: "",
      };
      reseededContent = map[id] || "";
      reseededHtml = plainToHtml(reseededContent);
    }
    onSectionsChange(sections.map(s => s.id === id ? { ...s, visible: true, suppressed: false, content: reseededContent, contentHtml: reseededHtml } : s));
    toast.success(`${section?.label || "Section"} restored`);
  }, [sections, onSectionsChange, sermon]);

  const moveSection = useCallback((id: string, dir: -1 | 1) => {
    const idx = sections.findIndex(s => s.id === id);
    if (idx < 0) return;
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= sections.length) return;
    const next = [...sections];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    onSectionsChange(next);
  }, [sections, onSectionsChange]);

  const keepTitle = () => { onTitleChange(titleDraft); setEditingTitle(false); };
  const cancelTitle = () => { setTitleDraft(title); setEditingTitle(false); };

  const style = useEmphasisStyle(sections, onSectionsChange);
  const visibleSections = sections.filter(s => s.visible);
  const hiddenSections = sections.filter(s => !s.visible);
  const hasContent = sections.some(s => (s.contentHtml || s.content).trim().length > 0);
  // Nothing has been written out yet: the page says so rather than showing ten empty sections.
  const preparing = isTyping && sections.every(s => !s.content?.trim());

  const menuIndex = menuFor ? visibleSections.findIndex(s => s.id === menuFor) : -1;
  const menuSection = menuIndex >= 0 ? visibleSections[menuIndex] : null;

  const fmt = activeEditor && !activeEditor.isDestroyed ? activeEditor : null;
  const tool = (label: string, active: boolean, run: (e: Editor) => void, inner: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => { if (fmt) run(fmt); }}
    >
      {inner}
    </button>
  );

  return (
    <article
      className={cn("mx-bpage mos-builder-draft", formatting && "mos-builder-fmt")}
      data-manuscript-scroller
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFormatting(false); }}
    >
      {isTyping && onSkipTyping && (
        <div className="mx-bskipw">
          <button type="button" className="mx-bskip" onClick={onSkipTyping} aria-label="Skip the typing animation and show the whole message">
            Skip animation
          </button>
        </div>
      )}

      <div className="mx-top">
        <p className="mx-label">Sermon manuscript</p>
        {visibleSections.length < sections.length && (
          <span className="mx-tagp mx-q">{visibleSections.length}/{sections.length} sections</span>
        )}
      </div>

      {style.available && hasContent && !isTyping && (
        <div className="mos-emph" aria-busy={style.working || undefined}>
          <label className="mos-emph-sw" title="Bold, highlight and italics, marked the way you mark your own manuscripts">
            <input
              type="checkbox"
              role="switch"
              checked={style.on || style.working}
              disabled={style.working}
              onChange={(e) => { if (e.target.checked) void style.put(); else style.takeOff(); }}
            />
            <span className="mos-emph-track" aria-hidden="true"><i /></span>
            <span>My bold &amp; highlight</span>
          </label>
          <span className="mos-emph-note" role="status">
            {style.working ? "Marking your message…" : null}
          </span>
          {!style.working && style.behind.length > 0 && (
            <button type="button" className="mos-emph-new" onClick={() => void style.put(style.behind)}>Mark the rest</button>
          )}
        </div>
      )}

      {editingTitle ? (
        <>
          <input
            className="mx-btitle"
            value={titleDraft}
            onChange={e => setTitleDraft(e.target.value)}
            aria-label="Message title"
            autoFocus
            onKeyDown={e => {
              if (e.key === "Enter") keepTitle();
              if (e.key === "Escape") cancelTitle();
            }}
          />
          <div className="mx-btedit">
            <button type="button" className="mx-btn mx-sm" onClick={keepTitle}>Keep</button>
            <button type="button" className="mx-btn mx-ghost mx-sm" onClick={cancelTitle}>Cancel</button>
          </div>
        </>
      ) : (
        <button type="button" className="mx-btitle" title="Rename this message" onClick={() => { setTitleDraft(title); setEditingTitle(true); }}>
          {title || "Untitled Message"}
        </button>
      )}

      {anchorStatement && anchorStatement.trim() && (
        <p className="mx-banchor">“{anchorStatement}”</p>
      )}

      <div className="mx-bfmt" role="toolbar" aria-label="Formatting">
        {tool("Bold", !!fmt?.isActive("bold"), (e) => e.chain().focus().toggleBold().run(), <b>B</b>)}
        {tool("Italic", !!fmt?.isActive("italic"), (e) => e.chain().focus().toggleItalic().run(), <i className="mos-builder-fi">I</i>)}
        {tool("Underline", !!fmt?.isActive("underline"), (e) => e.chain().focus().toggleUnderline().run(), <span className="mos-builder-fu">U</span>)}
        {tool("Highlight", !!fmt?.isActive("highlight"), (e) => e.chain().focus().toggleHighlight().run(), <Highlighter />)}
        <i className="mx-sep" />
        {tool("Heading", !!fmt?.isActive("heading", { level: 2 }), (e) => e.chain().focus().toggleHeading({ level: 2 }).run(), "H")}
        {tool("Bullet list", !!fmt?.isActive("bulletList"), (e) => e.chain().focus().toggleBulletList().run(), <List />)}
        {tool("Numbered list", !!fmt?.isActive("orderedList"), (e) => e.chain().focus().toggleOrderedList().run(), <ListOrdered />)}
      </div>

      {preparing && <p className="mx-bprep">Preparing your message…</p>}

      {!hasContent && !isTyping && (
        <p className="mx-vnote mos-builder-emptynote">
          Start a conversation with the Message Assistant. Content will flow here as you build together.
        </p>
      )}

      {visibleSections.map((section, idx) => (
        <SectionBlock
          key={section.id}
          section={section}
          number={nn(idx)}
          waiting={isTyping && !(section.contentHtml || section.content || "").trim()}
          onContentChange={(html, plain) => updateSection(section.id, html, plain)}
          onOpenMenu={() => setMenuFor(section.id)}
          onAskAssistant={onAskAssistant ? () => onAskAssistant(section.id) : undefined}
          onEditorFocus={(editor) => { setActiveEditor(editor); setFormatting(true); }}
          isActive={activeEditSectionId === section.id}
        />
      ))}

      {/* Hidden/suppressed sections */}
      {hiddenSections.length > 0 && hasContent && !isTyping && (
        <div className="mx-bavail">
          <p className="mx-label">Available sections</p>
          <div className="mx-chips">
            {hiddenSections.map(s => (
              <button key={s.id} type="button" className="mx-chip mx-sm" onClick={() => restoreSection(s.id)}>
                <Plus strokeWidth={2} />{s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <BuilderSheet
        open={!!menuSection}
        onClose={() => setMenuFor(null)}
        label={menuSection?.label || "Section"}
        n={menuSection ? nn(menuIndex) : undefined}
        eyebrow="Section"
        title={menuSection?.label}
      >
        {menuSection && (
          <>
            {onAskCoach && (
              <>
                <p className="mx-f-label">Ask the assistant</p>
                <div className="mx-chips">
                  {COACH_ACTIONS.map((action) => (
                    <button key={action} type="button" className="mx-chip mx-sm" onClick={() => { setMenuFor(null); onAskCoach(menuSection.id, action); }}>
                      {action}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="mos-builder-opts">
              {onAskAssistant && (
                <button type="button" className="mx-mi" onClick={() => { setMenuFor(null); onAskAssistant(menuSection.id); }}>
                  <Pencil />Edit with Assistant
                </button>
              )}
              {style.available && (
                <button
                  type="button"
                  className="mx-mi"
                  disabled={style.working}
                  onClick={() => {
                    setMenuFor(null);
                    if (isStyled(menuSection)) style.takeOff([menuSection.id]); else void style.put([menuSection.id]);
                  }}
                >
                  <PenLine />{isStyled(menuSection) ? "Take off my bold & highlight" : "Add my bold & highlight"}<small>This section only</small>
                </button>
              )}
              <button type="button" className="mx-mi" disabled={menuIndex === 0} onClick={() => moveSection(menuSection.id, -1)}>
                <ChevronUp strokeWidth={2} />Move up
              </button>
              <button type="button" className="mx-mi" disabled={menuIndex === visibleSections.length - 1} onClick={() => moveSection(menuSection.id, 1)}>
                <ChevronDown strokeWidth={2} />Move down
              </button>
              <button type="button" className="mx-mi mx-danger" onClick={() => { setMenuFor(null); suppressSection(menuSection.id); }}>
                <Trash2 />Remove section<small>It won’t return on rebuild</small>
              </button>
            </div>
          </>
        )}
      </BuilderSheet>
    </article>
  );
}

/* ── One numbered section of the manuscript ── */

interface SectionBlockProps {
  section: DraftSection;
  number: string;
  /** Not written out yet while a new message is being typed onto the page. */
  waiting: boolean;
  onContentChange: (html: string, plain: string) => void;
  onOpenMenu: () => void;
  onAskAssistant?: () => void;
  onEditorFocus: (editor: Editor) => void;
  isActive?: boolean;
}

function SectionBlock({ section, number, waiting, onContentChange, onOpenMenu, onAskAssistant, onEditorFocus, isActive }: SectionBlockProps) {
  // Editor seed: prefer durable HTML; fall back to plain text converted to HTML.
  const seedHtml = sectionHtml(section);

  return (
    <section className={cn("mx-bsec", waiting && "mx-wait", isActive && "mos-builder-editing")} data-sec={section.id} id={`bsec-${section.id}`}>
      <div className="mx-bsec-h">
        <span className="mx-n">{number}</span>
        <span className="mx-l">{section.label}</span>
        <span className="mx-sp" />
        {onAskAssistant && (
          <button
            type="button"
            className="mx-bs-btn"
            onClick={onAskAssistant}
            title="Edit with Assistant"
            aria-label={`Edit ${section.label} with the Message Assistant`}
            aria-pressed={isActive || undefined}
          >
            <Pencil />
          </button>
        )}
        <button type="button" className="mx-bs-btn" onClick={onOpenMenu} title="Section options" aria-label={`${section.label} options`}>
          <MoreHorizontal />
        </button>
      </div>

      {/* Section content — rich editor (bold/italic/underline/highlight/headings/lists) */}
      <SectionRichEditor
        contentHtml={seedHtml}
        placeholder={`Write your ${section.label.toLowerCase()} here…`}
        ariaLabel={section.label}
        editorClass="mx-nbody mx-bsec-b"
        bubble={false}
        onChange={onContentChange}
        onEditorFocus={onEditorFocus}
      />
    </section>
  );
}
