import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, X, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import AudioWaveform from "@/components/ui/AudioWaveform";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface MicButtonProps {
  /** Called once with the final transcribed text after the user confirms (✓). */
  onTranscript: (text: string) => void;
  /** Optional: receives the live MediaStream while listening (null when stopped).
   *  When provided AND `inlineRecorder` is false, the parent renders its own UI. */
  onStream?: (stream: MediaStream | null) => void;
  /** When true (default), the button morphs into the Lovable-style recorder pill
   *  with X / waveform / ● → ✓ controls inline. Set false to keep parent in control. */
  inlineRecorder?: boolean;
  className?: string;
  size?: "sm" | "default" | "icon";
}

/**
 * Lovable-style voice capture button.
 * Uses MediaRecorder + Whisper (server-side). No Web Speech API — too unreliable in iframes.
 *
 * States: idle → recording → processing → idle
 * Inline UI (when inlineRecorder=true):
 *   [ X discard ]  [ ░░ animated waveform ░░ ]  [ ● stop ]
 *   After stop:                                  [ ✓ send / X discard ]
 */
export default function MicButton({
  onTranscript,
  onStream,
  inlineRecorder = true,
  className,
  size = "icon",
}: MicButtonProps) {
  const [status, setStatus] = useState<"idle" | "recording" | "processing">("idle");
  const [stream, setStream] = useState<MediaStream | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  const onStreamRef = useRef(onStream);
  useEffect(() => { onTranscriptRef.current = onTranscript; }, [onTranscript]);
  useEffect(() => { onStreamRef.current = onStream; }, [onStream]);

  const cleanupStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
    onStreamRef.current?.(null);
  }, []);

  const startRecording = useCallback(async () => {
    if (status !== "idle") return;

    // Request mic permission inside the user gesture
    let s: MediaStream;
    try {
      s = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e: any) {
      console.error("[MicButton] getUserMedia failed:", e);
      if (e?.name === "NotAllowedError" || e?.name === "SecurityError") {
        toast.error("Microphone access denied. Enable it in your browser settings.");
      } else if (e?.name === "NotFoundError") {
        toast.error("No microphone found. Please connect one and try again.");
      } else {
        toast.error("Could not access microphone.");
      }
      return;
    }

    try {
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "audio/webm";

      const recorder = new MediaRecorder(s, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current = recorder;
      streamRef.current = s;
      setStream(s);
      onStreamRef.current?.(s);
      recorder.start(250);
      setStatus("recording");
    } catch (e) {
      console.error("[MicButton] MediaRecorder start failed:", e);
      toast.error("Could not start recording.");
      s.getTracks().forEach((t) => t.stop());
    }
  }, [status]);

  /** Discard the in-progress recording without transcribing. */
  const discard = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try { recorder.onstop = null; recorder.stop(); } catch { /* noop */ }
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    cleanupStream();
    setStatus("idle");
  }, [cleanupStream]);

  /** Stop and transcribe via Whisper. */
  const confirm = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setStatus("idle");
      return;
    }

    setStatus("processing");

    // Wait for the final chunk
    await new Promise<void>((resolve) => {
      recorder.addEventListener("stop", () => resolve(), { once: true });
      try { recorder.stop(); } catch { resolve(); }
    });

    cleanupStream();
    mediaRecorderRef.current = null;

    const chunks = chunksRef.current;
    chunksRef.current = [];

    if (chunks.length === 0) {
      toast.info("No audio captured. Try again.");
      setStatus("idle");
      return;
    }

    try {
      const blob = new Blob(chunks, { type: chunks[0].type || "audio/webm" });
      const buffer = await blob.arrayBuffer();
      // Convert to base64 in chunks to avoid stack overflow on large recordings
      let binary = "";
      const bytes = new Uint8Array(buffer);
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunkSize)));
      }
      const base64 = btoa(binary);

      const { data, error } = await invokeEdgeFunction("transcribe-audio", { audioBase64: base64, mimeType: blob.type }, TIMEOUT.TRANSCRIPTION);

      if (error) throw error;

      if (data?.transcript?.trim()) {
        onTranscriptRef.current(data.transcript.trim());
      } else if (data?.noSpeech) {
        toast.info("No speech detected. Try speaking louder or closer to the mic.");
      } else {
        toast.info("Could not understand audio. Please try again.");
      }
    } catch (e: any) {
      console.error("[MicButton] Transcription failed:", e);
      toast.error("Transcription failed. Please try again.");
    } finally {
      setStatus("idle");
    }
  }, [cleanupStream]);

  // ESC to discard
  useEffect(() => {
    if (status !== "recording") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        discard();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, discard]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        try { recorder.onstop = null; recorder.stop(); } catch { /* noop */ }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // ── INLINE RECORDER UI (Lovable-style: X | waveform | ● / ✓) ──
  if (inlineRecorder && status === "recording" && stream) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-2 rounded-full bg-card/80 border border-border/40 pl-1.5 pr-1.5 py-1 shadow-sm animate-in fade-in zoom-in-95 duration-200",
          className
        )}
      >
        {/* Discard */}
        <button
          type="button"
          onClick={discard}
          className="h-7 w-7 rounded-full flex items-center justify-center bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors"
          title="Discard recording (Esc)"
          aria-label="Discard recording"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        {/* Live waveform */}
        <div className="flex-1 min-w-[120px]">
          <AudioWaveform stream={stream} />
        </div>

        {/* Stop & send (black circle with white check, Lovable-style) */}
        <button
          type="button"
          onClick={confirm}
          className="h-8 w-8 rounded-full flex items-center justify-center bg-foreground text-background hover:bg-foreground/85 transition-colors shadow-sm"
          title="Stop and send"
          aria-label="Stop and transcribe"
        >
          <Check className="h-4 w-4" strokeWidth={3} />
        </button>
      </div>
    );
  }

  // ── PROCESSING ──
  if (status === "processing") {
    return (
      <button
        type="button"
        disabled
        className={cn(
          "h-8 w-8 rounded-full flex items-center justify-center bg-muted text-muted-foreground",
          className
        )}
        title="Transcribing…"
        aria-label="Transcribing"
      >
        <Loader2 className="h-4 w-4 animate-spin" />
      </button>
    );
  }

  // ── IDLE: simple mic button ──
  return (
    <button
      type="button"
      onClick={startRecording}
      className={cn(
        "h-8 w-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors",
        className
      )}
      title="Start voice recording"
      aria-label="Start voice recording"
    >
      <Mic className="h-4 w-4" />
    </button>
  );
}
