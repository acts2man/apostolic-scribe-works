import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useRef } from "react";
import { Bold, Italic, Underline as UnderlineIcon, Highlighter, List as ListIcon, ListOrdered, Heading2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  /** HTML content. If empty, the editor renders empty and shows the placeholder. */
  contentHtml: string;
  placeholder?: string;
  onChange: (html: string, plainText: string) => void;
  /** Called once when the user first interacts (used to trigger autosave timers). */
  onFocus?: () => void;
  /** Called with this section's editor each time it takes focus, so one shared toolbar can act on whichever section is being written in. */
  onEditorFocus?: (editor: Editor) => void;
  /** What a screen reader calls the editable area (the section's name). */
  ariaLabel?: string;
  /** Classes for the editable element. The default is the compact look this editor has always had. */
  editorClass?: string;
  /** The floating toolbar that appears over a selection. Turn it off where the page carries its own formatting bar. */
  bubble?: boolean;
}

const DEFAULT_EDITOR_CLASS =
  "prose prose-invert max-w-none focus:outline-none text-[15px] leading-[1.95] font-serif min-h-[60px] [&_p]:my-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0";

/**
 * Compact per-section rich editor used inside DraftCanvas.
 * Supports bold / italic / underline / highlight / headings / lists.
 * Emits both HTML (durable, what we persist) and plain text (used by AI engines
 * and by views that don't render HTML — e.g. Preach scroll, regenerate prompts).
 */
export default function SectionRichEditor({ contentHtml, placeholder, onChange, onFocus, onEditorFocus, ariaLabel, editorClass, bubble = true }: Props) {
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const lastEmittedRef = useRef<string>(contentHtml);
  const onEditorFocusRef = useRef(onEditorFocus);
  onEditorFocusRef.current = onEditorFocus;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        bulletList: {},
        orderedList: {},
      }),
      Underline,
      Highlight.configure({ multicolor: false }),
      Placeholder.configure({ placeholder: placeholder || "Write here…" }),
    ],
    content: contentHtml || "",
    editorProps: {
      attributes: {
        class: editorClass || DEFAULT_EDITOR_CLASS,
        ...(ariaLabel ? { "aria-label": ariaLabel } : {}),
      },
    },
    onFocus: ({ editor }) => { onFocus?.(); onEditorFocusRef.current?.(editor); },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const plain = editor.getText();
      // Treat the empty TipTap doc as truly empty so it round-trips cleanly.
      const normalizedHtml = html === "<p></p>" ? "" : html;
      if (normalizedHtml === lastEmittedRef.current) return;
      lastEmittedRef.current = normalizedHtml;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        onChange(normalizedHtml, plain);
      }, 200);
    },
  });

  // Sync external HTML updates (e.g. Send to Draft replacing the section content,
  // or a sermon being loaded). Skip when the change came from this editor itself.
  useEffect(() => {
    if (!editor) return;
    if (contentHtml === lastEmittedRef.current) return;
    const current = editor.getHTML();
    const incoming = contentHtml || "";
    // Compare against TipTap's normalized form to avoid feedback loops
    if (current === incoming || (current === "<p></p>" && incoming === "")) return;
    editor.commands.setContent(incoming, { emitUpdate: false });
    lastEmittedRef.current = incoming;
  }, [contentHtml, editor]);

  if (!editor) return null;

  return (
    <div className="relative">
      {bubble && <BubbleMenu
        editor={editor}
        shouldShow={({ editor }) => {
          const { from, to } = editor.state.selection;
          return to - from > 0;
        }}
      >
        <div className="flex items-center gap-0.5 rounded-lg border border-border/40 bg-popover/95 backdrop-blur-md shadow-lg p-1">
          <ToolBtn active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
            <Bold className="h-3 w-3" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
            <Italic className="h-3 w-3" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline">
            <UnderlineIcon className="h-3 w-3" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Highlight">
            <Highlighter className="h-3 w-3" />
          </ToolBtn>
          <span className="w-px h-3.5 bg-border/40 mx-0.5" />
          <ToolBtn active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading">
            <Heading2 className="h-3 w-3" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">
            <ListIcon className="h-3 w-3" />
          </ToolBtn>
          <ToolBtn active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list">
            <ListOrdered className="h-3 w-3" />
          </ToolBtn>
        </div>
      </BubbleMenu>}
      <EditorContent editor={editor} />
    </div>
  );
}

function ToolBtn({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      title={title}
      className={cn(
        "h-6 w-6 flex items-center justify-center rounded transition-colors",
        active ? "bg-accent/20 text-accent" : "text-muted-foreground hover:bg-muted/30 hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

/** Minimal sanitizer for read-only HTML rendering in Preach mode.
 *  We only ever consume HTML produced by our own TipTap editor (StarterKit +
 *  Underline + Highlight), so we whitelist the exact tags it can emit. */
const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "mark", "hr",
  "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "code",
]);

export function sanitizeSectionHtml(html: string): string {
  if (!html) return "";
  if (typeof DOMParser === "undefined") return html;
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
    const root = doc.body.firstChild as HTMLElement | null;
    if (!root) return "";
    const walk = (node: Element) => {
      Array.from(node.children).forEach((child) => {
        const tag = child.tagName.toLowerCase();
        if (!ALLOWED_TAGS.has(tag)) {
          // Replace disallowed elements with their text content
          const text = doc.createTextNode(child.textContent || "");
          child.replaceWith(text);
          return;
        }
        // Strip all attributes (no scripts, no inline styles, no event handlers)
        Array.from(child.attributes).forEach((attr) => child.removeAttribute(attr.name));
        walk(child);
      });
    };
    walk(root);
    return root.innerHTML;
  } catch {
    return html;
  }
}
