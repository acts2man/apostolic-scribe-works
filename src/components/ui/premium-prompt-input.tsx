import { useState, useRef, useEffect, useCallback } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowUpIcon, Loader2 } from "lucide-react";

interface PremiumPromptInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  isLoading?: boolean;
  disabled?: boolean;
  quickActions?: { icon: React.ReactNode; label: string; onClick: () => void }[];
  className?: string;
}

function useAutoResizeTextarea({ minHeight, maxHeight }: { minHeight: number; maxHeight?: number }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      if (reset) {
        textarea.style.height = `${minHeight}px`;
        return;
      }
      textarea.style.height = `${minHeight}px`;
      const newHeight = Math.max(minHeight, Math.min(textarea.scrollHeight, maxHeight ?? Infinity));
      textarea.style.height = `${newHeight}px`;
    },
    [minHeight, maxHeight]
  );

  useEffect(() => {
    if (textareaRef.current) textareaRef.current.style.height = `${minHeight}px`;
  }, [minHeight]);

  return { textareaRef, adjustHeight };
}

export default function PremiumPromptInput({
  value,
  onChange,
  onSubmit,
  placeholder = "Type your request...",
  isLoading = false,
  disabled = false,
  quickActions,
  className,
}: PremiumPromptInputProps) {
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 48,
    maxHeight: 150,
  });

  const canSend = value.trim().length > 0 && !isLoading && !disabled;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && canSend) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className={cn("w-full max-w-xl mx-auto space-y-4", className)}>
      <div className="rounded-2xl border border-border/40 bg-card/80 backdrop-blur-sm shadow-[var(--shadow-card)] overflow-hidden transition-all duration-200 focus-within:border-accent/30 focus-within:shadow-[var(--shadow-elevated)]">
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            adjustHeight();
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "w-full px-5 py-4 resize-none border-none min-h-[48px]",
            "bg-transparent text-foreground text-sm",
            "focus-visible:ring-0 focus-visible:ring-offset-0",
            "placeholder:text-muted-foreground/50"
          )}
          style={{ overflow: "hidden" }}
        />

        <div className="flex items-center justify-end px-3 pb-3">
          <Button
            onClick={onSubmit}
            disabled={!canSend}
            size="icon"
            className={cn(
              "h-9 w-9 rounded-xl transition-all duration-200",
              canSend
                ? "bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm"
                : "bg-muted/50 text-muted-foreground cursor-not-allowed"
            )}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowUpIcon className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      {quickActions && quickActions.length > 0 && (
        <div className="flex items-center justify-center flex-wrap gap-2">
          {quickActions.map((action, i) => (
            <button
              key={i}
              onClick={action.onClick}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-border/30 bg-card/50 text-muted-foreground text-xs hover:text-foreground hover:border-border/60 hover:bg-muted/30 transition-all duration-200"
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
