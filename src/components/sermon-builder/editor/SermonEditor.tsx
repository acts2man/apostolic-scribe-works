import { useEditor, EditorContent } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { useEffect, useCallback, useRef, useState } from "react";
import EditorToolbar from "./EditorToolbar";
import AIBubbleMenu from "./AIBubbleMenu";

interface Props {
  content: string;
  onChange: (html: string) => void;
  onEnhanceSelection: (action: string, text: string) => Promise<string>;
  placeholder?: string;
  lockedSections?: Set<string>;
}

export default function SermonEditor({ content, onChange, onEnhanceSelection, placeholder }: Props) {
  const [isEnhancing, setIsEnhancing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        bulletList: {},
        orderedList: {},
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({
        placeholder: placeholder || "Start writing your sermon...",
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class: "prose prose-invert max-w-none focus:outline-none min-h-[60vh] px-8 py-6 text-foreground leading-relaxed",
      },
    },
    onUpdate: ({ editor }) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        onChange(editor.getHTML());
      }, 500);
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [content, editor]);

  const handleAIAction = useCallback(async (action: string) => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, " ");
    if (!selectedText.trim()) return;

    setIsEnhancing(true);
    try {
      const enhanced = await onEnhanceSelection(action, selectedText);
      editor.chain().focus().deleteRange({ from, to }).insertContent(enhanced).run();
    } finally {
      setIsEnhancing(false);
    }
  }, [editor, onEnhanceSelection]);

  const handleInsertAI = useCallback(async (action: string) => {
    if (!editor) return;
    const pos = editor.state.selection.to;
    const contextBefore = editor.state.doc.textBetween(Math.max(0, pos - 500), pos, " ");

    setIsEnhancing(true);
    try {
      const generated = await onEnhanceSelection(action, contextBefore);
      editor.chain().focus().insertContent(`<p>${generated}</p>`).run();
    } finally {
      setIsEnhancing(false);
    }
  }, [editor, onEnhanceSelection]);

  if (!editor) return null;

  return (
    <div className="glass-card overflow-hidden">
      <EditorToolbar editor={editor} onInsertAI={handleInsertAI} isEnhancing={isEnhancing} />

      {editor && (
        <BubbleMenu
          editor={editor}
          tippyOptions={{ duration: 150, placement: "top" }}
          shouldShow={({ editor }) => {
            const { from, to } = editor.state.selection;
            return to - from > 3;
          }}
        >
          <AIBubbleMenu onAction={handleAIAction} isEnhancing={isEnhancing} />
        </BubbleMenu>
      )}

      <div className="sermon-editor-content bg-card/50 rounded-b-lg border-t border-border/50">
        <div className="max-w-3xl mx-auto">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
