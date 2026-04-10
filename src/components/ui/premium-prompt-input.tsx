import { useState, useRef, useEffect, useCallback } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowUpIcon, Loader2, Mic, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface PremiumPromptInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  isLoading?: boolean;
  disabled?: boolean;
  showMic?: boolean;
  quickActions?: { icon: React.ReactNode; label: string; onClick: () => void }[];
  className?: string;
}

function useAutoResizeTextarea({ minHeight, maxHeight }: { minHeight: number; maxHeight?: number }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      if (reset) { textarea.style.height = `${minHeight}px`; return; }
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
  showMic = true,
  quickActions,
  className,
}: PremiumPromptInputProps) {
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({ minHeight: 52, maxHeight: 160 });
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const canSend = value.trim().length > 0 && !isLoading && !disabled;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && canSend) {
      e.preventDefault();
      onSubmit();
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        await transcribeAudio(blob);
      };
      mediaRecorder.start();
      setIsRecording(true);
    } catch { /* mic permission denied */ }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const transcribeAudio = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve((reader.result as string).split(",")[1]);
        reader.readAsDataURL(blob);
      });
      const { data, error } = await supabase.functions.invoke("transcribe-audio", {
        body: { audio: base64, mimeType: "audio/webm" },
      });
      if (error) throw error;
      if (data?.text) onChange(value ? value + " " + data.text : data.text);
    } catch (err) {
      console.error("Transcription failed:", err);
    } finally {
      setIsTranscribing(false);
    }
  };

  return (
    <div className={cn("w-full max-w-2xl mx-auto space-y-5", className)}>
      {/* Immersive container */}
      <div className="relative rounded-2xl overflow-hidden">
        {/* Background gradient layer */}
        <div className="absolute inset-0 bg-gradient-to-b from-[hsl(var(--card))] to-[hsl(var(--background))] opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-tr from-accent/[0.04] via-transparent to-accent/[0.02]" />
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[400px] h-[200px] bg-accent/[0.06] rounded-full blur-[80px] pointer-events-none" />

        {/* Input card */}
        <div className="relative z-10 m-[1px] rounded-2xl border border-border/30 bg-card/70 backdrop-blur-xl shadow-[0_8px_40px_-12px_hsl(var(--accent)/0.08)]">
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => { onChange(e.target.value); adjustHeight(); }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={cn(
              "w-full px-5 py-4 resize-none border-none min-h-[52px]",
              "bg-transparent text-foreground text-sm leading-relaxed",
              "focus-visible:ring-0 focus-visible:ring-offset-0",
              "placeholder:text-muted-foreground/40"
            )}
            style={{ overflow: "hidden" }}
          />

          {/* Footer row */}
          <div className="flex items-center justify-between px-4 pb-3">
            {/* Left: Mic */}
            <div>
              {showMic && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isTranscribing}
                  className={cn(
                    "h-9 w-9 rounded-xl transition-all duration-200",
                    isRecording
                      ? "text-destructive bg-destructive/10 hover:bg-destructive/15"
                      : "text-muted-foreground/60 hover:text-foreground hover:bg-muted/40"
                  )}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isRecording ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </Button>
              )}
            </div>

            {/* Right: Send */}
            <Button
              onClick={onSubmit}
              disabled={!canSend}
              size="icon"
              className={cn(
                "h-9 w-9 rounded-xl transition-all duration-200",
                canSend
                  ? "bg-accent text-accent-foreground hover:bg-accent/90 shadow-[0_2px_8px_hsl(var(--accent)/0.25)]"
                  : "bg-muted/30 text-muted-foreground/40 cursor-not-allowed"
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
      </div>

      {/* Quick actions */}
      {quickActions && quickActions.length > 0 && (
        <div className="flex items-center justify-center flex-wrap gap-2">
          {quickActions.map((action, i) => (
            <button
              key={i}
              onClick={action.onClick}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-border/25 bg-card/40 text-muted-foreground/70 text-xs hover:text-foreground hover:border-border/50 hover:bg-card/70 transition-all duration-200"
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
