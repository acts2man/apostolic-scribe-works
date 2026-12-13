import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from "react";
import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { AlignCenter, AlignLeft, AlignRight, List, ListOrdered, Minus } from "lucide-react";
import MicButton from "@/components/ui/MicButton";

export interface NoteRichTextHandle {
  /** Put the caret at the start of the writing. */
  focus: () => void;
}

interface NoteRichTextProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  /** Rendered on the sheet above the writing: where the note came from, and its title. */
  children?: ReactNode;
}

/**
 * The writing surface of the note page: the formatting row across the top and
 * the sheet under it. The same editor the note has always had (TipTap with the
 * same extensions as `ui/RichTextField`, HTML in and HTML out), drawn the way
 * the design draws it.
 */
const NoteRichText = forwardRef<NoteRichTextHandle, NoteRichTextProps>(function NoteRichText(
  { value, onChange, placeholder = "Write…", children },
  ref,
) {
  // Tracks the HTML the editor currently reflects, so external `value` changes
  // (switching records) re-seed the editor while user keystrokes don't loop.
  const lastHtml = useRef<string>(value || "");

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, bulletList: {}, orderedList: {} }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder }),
    ],
    content: value || "",
    editorProps: {
      attributes: { class: "mx-nbody", role: "textbox", "aria-multiline": "true", "aria-label": "Note" },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      lastHtml.current = html;
      onChange(html);
    },
  });

  // External value → editor (no emit, so it can't loop back into onChange).
  useEffect(() => {
    if (!editor) return;
    const next = value || "";
    if (next !== lastHtml.current) {
      lastHtml.current = next;
      editor.commands.setContent(next, { emitUpdate: false });
    }
  }, [value, editor]);

  useImperativeHandle(ref, () => ({
    focus: () => {
      if (!editor) return;
      // The command waits a frame before it focuses; take the focus now so the next key lands here.
      editor.view.focus();
      editor.commands.focus("start");
    },
  }), [editor]);

  // Which controls are lit follows the caret, not only the typing.
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => e ? {
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      h1: e.isActive("heading", { level: 1 }), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
      ul: e.isActive("bulletList"), ol: e.isActive("orderedList"),
      left: e.isActive({ textAlign: "left" }), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }),
    } : null,
  });

  if (!editor) return null;

  const tool = (label: string, pressed: boolean | undefined, run: () => void, inner: ReactNode) => (
    // Keeping the press from taking focus leaves the caret, and a phone's keyboard, where they were.
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onMouseDown={(e) => e.preventDefault()} onClick={run}>{inner}</button>
  );

  return (
    <>
      <div className="mx-ntools" role="toolbar" aria-label="Formatting">
        {tool("Bold", !!on?.bold, () => editor.chain().focus().toggleBold().run(), <b>B</b>)}
        {tool("Italic", !!on?.italic, () => editor.chain().focus().toggleItalic().run(), <i style={{ fontFamily: "var(--mx-read)", fontSize: 18 }}>I</i>)}
        {tool("Underline", !!on?.underline, () => editor.chain().focus().toggleUnderline().run(), <span style={{ textDecoration: "underline" }}>U</span>)}
        {tool("Strikethrough", !!on?.strike, () => editor.chain().focus().toggleStrike().run(), <span style={{ textDecoration: "line-through" }}>S</span>)}
        <i className="mx-sep" />
        {tool("Heading 1", !!on?.h1, () => editor.chain().focus().toggleHeading({ level: 1 }).run(), "H1")}
        {tool("Heading 2", !!on?.h2, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), "H2")}
        {tool("Heading 3", !!on?.h3, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), "H3")}
        <i className="mx-sep" />
        {tool("Bullet list", !!on?.ul, () => editor.chain().focus().toggleBulletList().run(), <List strokeWidth={1.8} />)}
        {tool("Ordered list", !!on?.ol, () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered strokeWidth={1.8} />)}
        <i className="mx-sep" />
        {tool("Align left", !!on?.left, () => editor.chain().focus().setTextAlign("left").run(), <AlignLeft strokeWidth={1.8} />)}
        {tool("Align center", !!on?.center, () => editor.chain().focus().setTextAlign("center").run(), <AlignCenter strokeWidth={1.8} />)}
        {tool("Align right", !!on?.right, () => editor.chain().focus().setTextAlign("right").run(), <AlignRight strokeWidth={1.8} />)}
        <i className="mx-sep" />
        {tool("Section break", undefined, () => editor.chain().focus().setHorizontalRule().run(), <Minus strokeWidth={1.8} />)}
        <span className="mos-notes-mic">
          <MicButton onTranscript={(text) => editor.chain().focus().insertContent(text + " ").run()} size="sm" />
        </span>
      </div>
      <div className="mx-nscroll">
        <div className="mx-nsheet">
          {children}
          <EditorContent editor={editor} />
        </div>
      </div>
    </>
  );
});

export default NoteRichText;
