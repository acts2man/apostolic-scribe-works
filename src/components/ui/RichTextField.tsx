import { useEffect, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight, Minus,
} from "lucide-react";
import MicButton from "@/components/ui/MicButton";
import { cn } from "@/lib/utils";

// Generic, controlled TipTap rich-text field. Decoupled from any data hook so it
// can be reused anywhere (study notes, the area-teaching admin editor, and the
// future journal). Value is HTML in / HTML out.
interface RichTextFieldProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
  editorClassName?: string;
  showMic?: boolean;
  /** Drop the bordered-box chrome so the field can be laid out as a page. */
  bare?: boolean;
  toolbarClassName?: string;
  contentClassName?: string;
  /** Wraps the editor body — used to render it as a document sheet. */
  sheetClassName?: string;
  /** Rendered inside the sheet, above the editor (e.g. a document title). */
  children?: React.ReactNode;
}

export default function RichTextField({
  value,
  onChange,
  placeholder = "Write…",
  className,
  editorClassName,
  showMic = true,
  bare = false,
  toolbarClassName,
  contentClassName,
  sheetClassName,
  children,
}: RichTextFieldProps) {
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
      attributes: {
        class: cn("prose prose-sm max-w-none focus:outline-none min-h-[160px] text-foreground", editorClassName),
      },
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

  if (!editor) return null;

  return (
    <div className={cn(!bare && "rounded-lg border border-border bg-background", className)}>
      <div
        className={cn(
          "px-2 py-1.5 flex items-center gap-1 flex-nowrap md:flex-wrap overflow-x-auto md:overflow-visible scrollbar-hide border-b border-border",
          toolbarClassName,
        )}
      >
        <Btn active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} label="Bold"><Bold className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} label="Italic"><Italic className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} label="Underline"><UnderlineIcon className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} label="Strikethrough"><Strikethrough className="h-3.5 w-3.5" /></Btn>
        <Divider />
        <Btn active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} label="Heading 1"><Heading1 className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} label="Heading 2"><Heading2 className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} label="Heading 3"><Heading3 className="h-3.5 w-3.5" /></Btn>
        <Divider />
        <Btn active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} label="Bullet list"><List className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} label="Ordered list"><ListOrdered className="h-3.5 w-3.5" /></Btn>
        <Divider />
        <Btn active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()} label="Align left"><AlignLeft className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()} label="Align center"><AlignCenter className="h-3.5 w-3.5" /></Btn>
        <Btn active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()} label="Align right"><AlignRight className="h-3.5 w-3.5" /></Btn>
        <Divider />
        <Btn active={false} onClick={() => editor.chain().focus().setHorizontalRule().run()} label="Section break"><Minus className="h-3.5 w-3.5" /></Btn>
        {showMic && (
          <div className="flex items-center shrink-0 ml-1">
            <MicButton
              onTranscript={(text) => editor.chain().focus().insertContent(text + " ").run()}
              size="sm"
              className="shrink-0"
            />
          </div>
        )}
      </div>
      <div className={cn(!bare && "px-3 py-2", contentClassName)}>
        <div className={sheetClassName}>
          {children}
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}

function Divider() {
  return <div className="w-px h-4 bg-border mx-1 shrink-0" />;
}

function Btn({
  active, onClick, label, children,
}: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={cn(
        "h-7 w-7 inline-flex items-center justify-center rounded-md transition-colors shrink-0",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
