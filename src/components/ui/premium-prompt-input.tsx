import { useState, useRef, useEffect, useCallback } from "react";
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
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({ minHeight: 56, maxHeight: 180 });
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
    <div className={cn("w-full max-w-2xl mx-auto space-y-4", className)}>
      {/* Main input container — dark card with subtle glow border */}
      <div className="relative group">
        {/* Outer glow */}
        <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-b from-white/[0.08] via-white/[0.04] to-transparent pointer-events-none" />

        {/* Card body */}
        <div className="relative rounded-2xl bg-[#1e1e1e] border border-white/[0.06] shadow-[0_4px_32px_rgba(0,0,0,0.5)]">
          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => { onChange(e.target.value); adjustHeight(); }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={cn(
              "w-full px-5 pt-5 pb-3 resize-none border-none min-h-[56px] bg-transparent",
              "text-white/90 text-[15px] leading-relaxed",
              "focus:outline-none focus:ring-0",
              "placeholder:text-white/25"
            )}
            style={{ overflow: "hidden" }}
          />

          {/* Bottom toolbar */}
          <div className="flex items-center justify-between px-4 pb-3.5">
            {/* Left side actions */}
            <div className="flex items-center gap-1">
              {showMic && (
                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isTranscribing}
                  className={cn(
                    "h-8 w-8 flex items-center justify-center rounded-lg transition-all duration-200",
                    isRecording
                      ? "text-red-400 bg-red-500/10 hover:bg-red-500/20"
                      : "text-white/30 hover:text-white/60 hover:bg-white/[0.06]"
                  )}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isRecording ? (
                    <Square className="w-3 h-3 fill-current" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>

            {/* Right: Send button */}
            <button
              onClick={onSubmit}
              disabled={!canSend}
              className={cn(
                "h-9 px-4 flex items-center gap-2 rounded-xl text-sm font-medium transition-all duration-200",
                canSend
                  ? "bg-accent text-accent-foreground hover:bg-accent/90 shadow-[0_2px_12px_hsl(var(--accent)/0.3)]"
                  : "bg-accent/30 text-accent-foreground/40 cursor-not-allowed"
              )}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span className={cn(canSend ? "opacity-100" : "opacity-0", "transition-opacity")}>Send</span>
                  <ArrowUpIcon className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Quick action chips */}
      {quickActions && quickActions.length > 0 && (
        <div className="flex items-center justify-center flex-wrap gap-2">
          {quickActions.map((action, i) => (
            <button
              key={i}
              onClick={action.onClick}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/[0.06] bg-white/[0.03] text-white/40 text-xs hover:text-white/70 hover:border-white/[0.12] hover:bg-white/[0.06] transition-all duration-200"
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
