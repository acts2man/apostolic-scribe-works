import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface MicButtonProps {
  /** Called once when the user stops dictation, with the final transcribed text. */
  onTranscript: (text: string) => void;
  /** Optional: called repeatedly while the user is speaking, with the current interim text.
   *  When provided, the button uses the browser's Web Speech API for live transcription
   *  (with a server-side Whisper fallback if the browser doesn't support it). */
  onInterimTranscript?: (text: string) => void;
  className?: string;
  size?: "sm" | "default" | "icon";
}

// Browser SpeechRecognition (webkit prefix on most engines)
const getSpeechRecognition = (): any => {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
};

export default function MicButton({ onTranscript, onInterimTranscript, className, size = "icon" }: MicButtonProps) {
  const [status, setStatus] = useState<"idle" | "listening" | "processing">("idle");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Web Speech API refs (live interim transcripts)
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef<string>("");
  const usingWebSpeechRef = useRef<boolean>(false);

  // ───── Web Speech API path (live word-by-word) ─────
  const startWebSpeech = useCallback(() => {
    const SR = getSpeechRecognition();
    if (!SR) return false;

    try {
      const recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      finalTranscriptRef.current = "";

      recognition.onresult = (event: any) => {
        let interim = "";
        let final = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0].transcript;
          if (result.isFinal) final += transcript;
          else interim += transcript;
        }
        if (final) finalTranscriptRef.current += final;
        const live = (finalTranscriptRef.current + " " + interim).trim();
        onInterimTranscript?.(live);
      };

      recognition.onerror = (e: any) => {
        // "no-speech" / "aborted" are common, ignore silently
        if (e.error && e.error !== "no-speech" && e.error !== "aborted") {
          console.warn("SpeechRecognition error:", e.error);
        }
      };

      recognition.onend = () => {
        // If still in listening state, the user hasn't manually stopped → restart for continuous capture
        if (status === "listening" && recognitionRef.current === recognition) {
          try { recognition.start(); } catch { /* already started */ }
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
      usingWebSpeechRef.current = true;
      return true;
    } catch (err) {
      console.warn("Web Speech start failed:", err);
      return false;
    }
  }, [onInterimTranscript, status]);

  const stopWebSpeech = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      try { recognition.onend = null; recognition.stop(); } catch { /* noop */ }
    }
    const finalText = finalTranscriptRef.current.trim();
    finalTranscriptRef.current = "";
    usingWebSpeechRef.current = false;
    return finalText;
  }, []);

  // ───── Whisper fallback path ─────
  const stopAndTranscribe = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setStatus("idle");
      return;
    }

    return new Promise<void>((resolve) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        mediaRecorderRef.current = null;

        const chunks = chunksRef.current;
        chunksRef.current = [];

        if (chunks.length === 0) {
          setStatus("idle");
          resolve();
          return;
        }

        setStatus("processing");

        try {
          const blob = new Blob(chunks, { type: chunks[0].type || "audio/webm" });
          const buffer = await blob.arrayBuffer();
          const base64 = btoa(
            new Uint8Array(buffer).reduce((s, b) => s + String.fromCharCode(b), "")
          );

          const { data, error } = await supabase.functions.invoke("transcribe-audio", {
            body: { audioBase64: base64, mimeType: blob.type },
          });

          if (error) throw error;

          if (data?.transcript?.trim()) {
            onTranscript(data.transcript.trim());
          } else if (data?.noSpeech) {
            toast.info("No speech detected. Try speaking louder or closer to the mic.");
          } else {
            toast.info("Could not understand audio. Please try again.");
          }
        } catch (e: any) {
          console.error("Transcription failed:", e);
          toast.error("Transcription failed. Please try again.");
        } finally {
          setStatus("idle");
          resolve();
        }
      };

      recorder.stop();
    });
  }, [onTranscript]);

  const startListening = useCallback(async () => {
    // Prefer Web Speech API when caller wants live interim transcripts AND browser supports it
    const canUseWebSpeech = !!onInterimTranscript && !!getSpeechRecognition();

    if (canUseWebSpeech) {
      try {
        // Still request mic to surface a clean permission UX
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // We don't actually need the stream for SpeechRecognition; release immediately
        stream.getTracks().forEach((t) => t.stop());
      } catch (e: any) {
        if (e.name === "NotAllowedError") {
          toast.error("Microphone access denied. Please enable it in your browser settings.");
        } else {
          toast.error("Could not access microphone.");
        }
        return;
      }

      const ok = startWebSpeech();
      if (ok) {
        setStatus("listening");
        return;
      }
      // fallthrough to Whisper if Web Speech failed to start
    }

    // ─ Whisper fallback ─
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "audio/webm";

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.start(1000);
      setStatus("listening");
    } catch (e: any) {
      console.error("Mic access error:", e);
      if (e.name === "NotAllowedError") {
        toast.error("Microphone access denied. Please enable it in your browser settings.");
      } else {
        toast.error("Could not access microphone. Please check your device.");
      }
      setStatus("idle");
    }
  }, [onInterimTranscript, startWebSpeech]);

  const stopListening = useCallback(async () => {
    if (usingWebSpeechRef.current) {
      const finalText = stopWebSpeech();
      if (finalText) onTranscript(finalText);
      setStatus("idle");
      return;
    }
    await stopAndTranscribe();
  }, [stopWebSpeech, stopAndTranscribe, onTranscript]);

  const toggle = () => {
    if (status === "listening") stopListening();
    else if (status === "idle") startListening();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.onend = null; recognitionRef.current.stop(); } catch { /* noop */ }
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      onClick={toggle}
      disabled={status === "processing"}
      className={cn(
        "shrink-0 rounded-lg transition-colors",
        status === "listening" && "text-red-500 bg-red-500/10 animate-pulse",
        status === "idle" && "text-muted-foreground hover:text-foreground",
        className
      )}
      title={
        status === "listening"
          ? "Stop & transcribe"
          : status === "processing"
            ? "Transcribing..."
            : "Voice input"
      }
    >
      {status === "listening" ? (
        <MicOff className="h-4 w-4" />
      ) : status === "processing" ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
    </Button>
  );
}
