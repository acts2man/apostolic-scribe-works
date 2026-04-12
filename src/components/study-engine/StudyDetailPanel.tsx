import { X, BookOpen, Languages, Link2, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface StudyDetailPanelProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  content?: any;
  type?: "word" | "verse" | "cross_reference" | "note";
}

export default function StudyDetailPanel({ open, onClose, title, content, type = "word" }: StudyDetailPanelProps) {
  if (!open) return null;

  const icons = {
    word: Languages,
    verse: BookOpen,
    cross_reference: Link2,
    note: StickyNote,
  };
  const Icon = icons[type];

  const renderContent = () => {
    if (!content) return <p className="text-xs text-muted-foreground/60">No detail to display.</p>;
    if (typeof content === "string") {
      return <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{content}</p>;
    }
    if (typeof content === "object" && content !== null) {
      return (
        <div className="space-y-3">
          {Object.entries(content).map(([k, v]) => (
            <div key={k} className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                {k.replace(/_/g, " ")}
              </span>
              <p className="text-sm text-foreground/85 leading-relaxed">
                {typeof v === "object" ? JSON.stringify(v, null, 2) : String(v)}
              </p>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-80 border-l border-border/50 bg-card flex flex-col h-full animate-in slide-in-from-right-4 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-accent/10 flex items-center justify-center">
            <Icon className="h-3.5 w-3.5 text-accent" />
          </div>
          <h3 className="text-sm font-semibold text-foreground capitalize">
            {title || "Detail"}
          </h3>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="h-7 w-7 p-0 rounded-lg">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <Separator className="bg-border/40" />

      <ScrollArea className="flex-1 px-5 py-4">
        {renderContent()}
      </ScrollArea>
    </div>
  );
}
