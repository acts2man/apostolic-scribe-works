import { useState } from "react";
import { Copy, FileText, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AddToNotesModal } from "@/components/notes/SelectionNotePopup";
import type { StudyNoteSource } from "@/hooks/useStudyNotesV2";

interface Props {
  /** Full message content to copy / save. */
  content: string;
  /** Where this message originated (used as the note source). */
  source: StudyNoteSource;
  /** Optional contextual reference (e.g. "John 3:16" or study title). */
  sourceReference?: string;
  /** Optional study id linkage. */
  sourceStudyId?: string;
  /** Visual variant. "light" = use muted/foreground tokens, "dark" = warm-white tones (Victory). */
  variant?: "light" | "dark";
  className?: string;
}

/**
 * Small action bar shown beneath companion / assistant chat bubbles.
 * Provides "Copy" and "Add to Notes" affordances.
 */
export function MessageActions({
  content,
  source,
  sourceReference,
  sourceStudyId,
  variant = "light",
  className,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Copied!", { duration: 1500 });
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy");
    }
  };

  const isDark = variant === "dark";

  const baseBtn = cn(
    "flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full transition-colors",
    isDark
      ? "bg-warm-white/5 text-warm-white/60 hover:text-warm-white hover:bg-warm-white/10 border border-warm-white/10"
      : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80",
  );

  return (
    <>
      <div className={cn("flex gap-1.5 mt-1.5", className)}>
        <button type="button" onClick={handleCopy} className={baseBtn} aria-label="Copy message">
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className={baseBtn}
          aria-label="Add to notes"
        >
          <FileText className="h-3 w-3" />
          Add to Notes
        </button>
      </div>

      <AddToNotesModal
        open={addOpen}
        onOpenChange={setAddOpen}
        selectedText={content}
        source={source}
        sourceReference={sourceReference}
        sourceStudyId={sourceStudyId}
      />
    </>
  );
}
