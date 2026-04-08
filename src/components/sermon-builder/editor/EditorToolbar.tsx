import { Editor } from "@tiptap/react";
import {
  Bold, Italic, Underline, Highlighter, List, ListOrdered,
  Heading1, Heading2, Heading3, AlignLeft, AlignCenter,
  Undo, Redo, Sparkles, BookOpen, ArrowRightLeft, Lightbulb, Loader2, Lock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";

interface Props {
  editor: Editor;
  onInsertAI: (action: string) => void;
  isEnhancing: boolean;
}

export default function EditorToolbar({ editor, onInsertAI, isEnhancing }: Props) {
  const ToolButton = ({ isActive, onClick, children, title }: {
    isActive?: boolean; onClick: () => void; children: React.ReactNode; title: string;
  }) => (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-md transition-colors ${
        isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 bg-muted/30 border-b border-border/50">
      {/* Text formatting */}
      <ToolButton isActive={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">
        <Bold className="h-4 w-4" />
      </ToolButton>
      <ToolButton isActive={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic">
        <Italic className="h-4 w-4" />
      </ToolButton>
      <ToolButton isActive={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline">
        <Underline className="h-4 w-4" />
      </ToolButton>
      <ToolButton isActive={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Highlight">
        <Highlighter className="h-4 w-4" />
      </ToolButton>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Headings */}
      <ToolButton isActive={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">
        <Heading1 className="h-4 w-4" />
      </ToolButton>
      <ToolButton isActive={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">
        <Heading2 className="h-4 w-4" />
      </ToolButton>
      <ToolButton isActive={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3">
        <Heading3 className="h-4 w-4" />
      </ToolButton>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Lists */}
      <ToolButton isActive={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet List">
        <List className="h-4 w-4" />
      </ToolButton>
      <ToolButton isActive={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered List">
        <ListOrdered className="h-4 w-4" />
      </ToolButton>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Alignment */}
      <ToolButton isActive={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()} title="Align Left">
        <AlignLeft className="h-4 w-4" />
      </ToolButton>
      <ToolButton isActive={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()} title="Align Center">
        <AlignCenter className="h-4 w-4" />
      </ToolButton>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Undo/Redo */}
      <ToolButton onClick={() => editor.chain().focus().undo().run()} title="Undo">
        <Undo className="h-4 w-4" />
      </ToolButton>
      <ToolButton onClick={() => editor.chain().focus().redo().run()} title="Redo">
        <Redo className="h-4 w-4" />
      </ToolButton>

      <div className="flex-1" />

      {/* AI Insert dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs border-accent/30 text-accent" disabled={isEnhancing}>
            {isEnhancing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Insert with Assistance
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={() => onInsertAI("expand")}>
            <Lightbulb className="h-4 w-4 mr-2" /> Expand this idea
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onInsertAI("illustration")}>
            <BookOpen className="h-4 w-4 mr-2" /> Add illustration here
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onInsertAI("scripture")}>
            <BookOpen className="h-4 w-4 mr-2" /> Add supporting scripture
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onInsertAI("transition")}>
            <ArrowRightLeft className="h-4 w-4 mr-2" /> Add transition
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
