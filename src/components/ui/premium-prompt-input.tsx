import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { ArrowUpIcon, Loader2, Mic, Square, CircleDot, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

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
  const { user } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Recording state ──
  const [isLiveRecording, setIsLiveRecording] = useState(false);
  const [isSaveRecording, setIsSaveRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordModeRef = useRef<"live" | "save">("live");

  const canSend = value.trim().length > 0 && !isLoading && !disabled;
  const isAnyRecording = isLiveRecording || isSaveRecording;

  // ── Auto-expand textarea when value changes ──
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "56px"; // reset
    const scrollH = ta.scrollHeight;
    ta.style.height = `${Math.min(Math.max(56, scrollH), 300)}px`;
    ta.style.overflow = scrollH > 300 ? "auto" : "hidden";
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && canSend) {
      e.preventDefault();
      onSubmit();
    }
  };

  // ── Timer for recording duration ──
  const startTimer = () => {
    setRecordingSeconds(0);
    timerRef.current = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
  };
  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  // ── Start recording (shared logic) ──
  const startRecording = async (mode: "live" | "save") => {
    try {
      recordModeRef.current = mode;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        stopTimer();
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });

        if (recordModeRef.current === "save") {
          await saveAndTranscribeAudio(blob);
        } else {
          await transcribeAudio(blob);
        }
      };

      mediaRecorder.start();
      startTimer();
      if (mode === "live") setIsLiveRecording(true);
      else setIsSaveRecording(true);
    } catch {
      toast.error("Microphone access denied. Please allow microphone in your browser settings.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsLiveRecording(false);
    setIsSaveRecording(false);
  };

  // ── Transcribe only (live mic) ──
  const transcribeAudio = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const base64 = await blobToBase64(blob);
      const { data, error } = await supabase.functions.invoke("transcribe-audio", {
        body: { audioBase64: base64, mimeType: "audio/webm" },
      });
      if (error) throw error;
      const text = data?.transcript || data?.text;
      if (text) onChange(value ? value + " " + text : text);
      else toast("No speech detected. Try again.");
    } catch (err) {
      console.error("Transcription failed:", err);
      toast.error("Transcription failed. Please try again.");
    } finally {
      setIsTranscribing(false);
    }
  };

  // ── Save audio file + transcribe (record & save) ──
  const saveAndTranscribeAudio = async (blob: Blob) => {
    setIsSaving(true);
    try {
      const fileName = `recording-${Date.now()}.webm`;
      const filePath = `${user?.id}/${fileName}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from("sermon-audio")
        .upload(filePath, blob, { contentType: "audio/webm" });

      if (uploadError) throw uploadError;

      toast.success("Audio saved successfully!");

      // Also transcribe
      const base64 = await blobToBase64(blob);
      const { data, error } = await supabase.functions.invoke("transcribe-audio", {
        body: { audioBase64: base64, mimeType: "audio/webm" },
      });
      if (error) throw error;
      const text = data?.transcript || data?.text;
      if (text) onChange(value ? value + " " + text : text);
    } catch (err) {
      console.error("Save/transcribe failed:", err);
      toast.error("Failed to save recording. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string).split(",")[1]);
      reader.readAsDataURL(blob);
    });

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const busy = isTranscribing || isSaving;

  return (
    <div className={cn("w-full max-w-2xl mx-auto space-y-4", className)}>
      <div className="relative group">
        {/* Outer glow */}
        <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-b from-warm-white/[0.08] via-warm-white/[0.04] to-transparent pointer-events-none" />

        {/* Card body */}
        <div className="relative rounded-2xl bg-charcoal-black border border-warm-white/[0.06] shadow-[0_4px_32px_hsl(var(--charcoal-black)/0.5)]">
          {/* Recording indicator */}
          {isAnyRecording && (
            <div className="flex items-center gap-2 px-5 pt-3 pb-0">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive/60" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-destructive" />
              </span>
              <span className="text-xs font-medium text-destructive/80">
                {isSaveRecording ? "Recording & Saving" : "Recording"} — {formatTime(recordingSeconds)}
              </span>
            </div>
          )}

          {/* Processing indicator */}
          {busy && (
            <div className="flex items-center gap-2 px-5 pt-3 pb-0">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent/70" />
              <span className="text-xs text-warm-white/50">
                {isSaving ? "Saving & transcribing…" : "Transcribing…"}
              </span>
            </div>
          )}

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={cn(
              "w-full px-5 pt-5 pb-3 resize-none border-none min-h-[56px] bg-transparent",
              "text-warm-white/90 text-[15px] leading-relaxed",
              "focus:outline-none focus:ring-0",
              "placeholder:text-warm-white/25"
            )}
          />

          {/* Bottom toolbar */}
          <div className="flex items-center justify-between px-4 pb-3.5">
            {/* Left side: mic buttons */}
            <div className="flex items-center gap-1">
              {showMic && !isAnyRecording && !busy && (
                <>
                  {/* Live transcribe mic */}
                  <button
                    type="button"
                    onClick={() => startRecording("live")}
                    title="Speak to type"
                    className="h-8 flex items-center gap-1.5 px-2 rounded-lg text-warm-white/30 hover:text-warm-white/60 hover:bg-warm-white/[0.06] transition-all duration-200"
                  >
                    <Mic className="w-4 h-4" />
                    <span className="text-[11px] hidden sm:inline">Voice</span>
                  </button>

                  {/* Record & save */}
                  <button
                    type="button"
                    onClick={() => startRecording("save")}
                    title="Record audio & save"
                    className="h-8 flex items-center gap-1.5 px-2 rounded-lg text-warm-white/30 hover:text-accent/70 hover:bg-accent/[0.06] transition-all duration-200"
                  >
                    <CircleDot className="w-4 h-4" />
                    <span className="text-[11px] hidden sm:inline">Record & Save</span>
                  </button>
                </>
              )}

              {/* Stop button during recording */}
              {isAnyRecording && (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="h-8 flex items-center gap-1.5 px-3 rounded-lg text-destructive bg-destructive/10 hover:bg-destructive/20 transition-all duration-200"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span className="text-xs font-medium">Stop</span>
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
                  <span>Send</span>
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
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-warm-white/[0.06] bg-warm-white/[0.03] text-warm-white/40 text-xs hover:text-warm-white/70 hover:border-warm-white/[0.12] hover:bg-warm-white/[0.06] transition-all duration-200"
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
