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
  /** Optional: receives the live MediaStream while listening (null when stopped).
   *  Use this to render a real-time waveform / amplitude visualisation. */
  onStream?: (stream: MediaStream | null) => void;
  className?: string;
  size?: "sm" | "default" | "icon";
}

// Browser SpeechRecognition (webkit prefix on most engines)
const getSpeechRecognition = (): any => {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
};

export default function MicButton({ onTranscript, onInterimTranscript, onStream, className, size = "icon" }: MicButtonProps) {
  const [status, setStatus] = useState<"idle" | "listening" | "processing">("idle");
  const statusRef = useRef<"idle" | "listening" | "processing">("idle");
  const setStatusBoth = useCallback((s: "idle" | "listening" | "processing") => {
    statusRef.current = s;
    setStatus(s);
  }, []);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Web Speech API refs (live interim transcripts)
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef<string>("");
  const usingWebSpeechRef = useRef<boolean>(false);
  const onInterimRef = useRef(onInterimTranscript);
  const onTranscriptRef = useRef(onTranscript);
  const onStreamRef = useRef(onStream);
  useEffect(() => { onInterimRef.current = onInterimTranscript; }, [onInterimTranscript]);
  useEffect(() => { onTranscriptRef.current = onTranscript; }, [onTranscript]);
  useEffect(() => { onStreamRef.current = onStream; }, [onStream]);

  // Helper: publish current stream to consumer (or null when stopped)
  const publishStream = useCallback((stream: MediaStream | null) => {
    onStreamRef.current?.(stream);
  }, []);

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
        onInterimRef.current?.(live);
      };

      recognition.onerror = (e: any) => {
        const code = e?.error;
        if (code === "not-allowed" || code === "service-not-allowed") {
          toast.error("Microphone access denied. Enable it in your browser settings.");
          statusRef.current = "idle";
          setStatus("idle");
        } else if (code && code !== "no-speech" && code !== "aborted") {
          console.warn("SpeechRecognition error:", code);
        }
      };

      recognition.onend = () => {
        // If still in listening state and this is the active recognition, restart
        if (statusRef.current === "listening" && recognitionRef.current === recognition) {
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
  }, []);

  const stopWebSpeech = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      try { recognition.onend = null; recognition.stop(); } catch { /* noop */ }
    }
    // Release the visualisation stream we kept open
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    publishStream(null);
    const finalText = finalTranscriptRef.current.trim();
    finalTranscriptRef.current = "";
    usingWebSpeechRef.current = false;
    return finalText;
  }, [publishStream]);

  // ───── Whisper fallback path ─────
  const stopAndTranscribe = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setStatusBoth("idle");
      return;
    }

    return new Promise<void>((resolve) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        publishStream(null);
        mediaRecorderRef.current = null;

        const chunks = chunksRef.current;
        chunksRef.current = [];

        if (chunks.length === 0) {
          setStatusBoth("idle");
          resolve();
          return;
        }

        setStatusBoth("processing");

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
            onTranscriptRef.current(data.transcript.trim());
          } else if (data?.noSpeech) {
            toast.info("No speech detected. Try speaking louder or closer to the mic.");
          } else {
            toast.info("Could not understand audio. Please try again.");
          }
        } catch (e: any) {
          console.error("Transcription failed:", e);
          toast.error("Transcription failed. Please try again.");
        } finally {
          setStatusBoth("idle");
          resolve();
        }
      };

      recorder.stop();
    });
  }, [setStatusBoth]);

  const stopAndTranscribe = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      setStatusBoth("idle");
      return;
    }
    return new Promise<void>((resolve) => {
      // The onstop handler set in startListening will resolve via setStatusBoth.
      // Re-bind here to capture the resolve closure.
      recorder.addEventListener("stop", () => resolve(), { once: true });
      recorder.stop();
    });
  }, [setStatusBoth]);

  const startListening = useCallback(async () => {
    // Prefer Web Speech API when caller wants live interim transcripts AND browser supports it
    const canUseWebSpeech = !!onInterimRef.current && !!getSpeechRecognition();

    // ALWAYS request mic permission first inside the user gesture.
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e: any) {
      console.error("Mic access error:", e);
      if (e?.name === "NotAllowedError" || e?.name === "SecurityError") {
        toast.error("Microphone access denied. Please enable it in your browser settings.");
      } else if (e?.name === "NotFoundError") {
        toast.error("No microphone found. Please connect a microphone and try again.");
      } else {
        toast.error("Could not access microphone. Please check your device.");
      }
      return;
    }

    if (canUseWebSpeech) {
      // Keep the stream open ONLY for waveform visualisation; SpeechRecognition opens its own.
      streamRef.current = stream;
      publishStream(stream);
      setStatusBoth("listening");
      const ok = startWebSpeech();
      if (ok) return;
      // Fallthrough: Web Speech failed — reuse the stream for Whisper recording
      setStatusBoth("idle");
    }

    // ─ Whisper fallback ─
    try {
      streamRef.current = stream;
      publishStream(stream);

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

      // Pre-bind onstop here so we can transcribe when stopAndTranscribe is called
      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        publishStream(null);
        mediaRecorderRef.current = null;

        const chunks = chunksRef.current;
        chunksRef.current = [];

        if (chunks.length === 0) {
          setStatusBoth("idle");
          return;
        }

        setStatusBoth("processing");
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
            onTranscriptRef.current(data.transcript.trim());
          } else if (data?.noSpeech) {
            toast.info("No speech detected. Try speaking louder or closer to the mic.");
          } else {
            toast.info("Could not understand audio. Please try again.");
          }
        } catch (e: any) {
          console.error("Transcription failed:", e);
          toast.error("Transcription failed. Please try again.");
        } finally {
          setStatusBoth("idle");
        }
      };

      recorder.start(250);
      setStatusBoth("listening");
    } catch (e: any) {
      console.error("MediaRecorder error:", e);
      toast.error("Could not start recording. Please try again.");
      stream?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      publishStream(null);
      setStatusBoth("idle");
    }
  }, [startWebSpeech, setStatusBoth, publishStream]);

  const stopListening = useCallback(async () => {
    if (usingWebSpeechRef.current) {
      const finalText = stopWebSpeech();
      if (finalText) onTranscriptRef.current(finalText);
      setStatusBoth("idle");
      return;
    }
    await stopAndTranscribe();
  }, [stopWebSpeech, stopAndTranscribe, setStatusBoth]);

  const toggle = () => {
    if (statusRef.current === "listening") stopListening();
    else if (statusRef.current === "idle") startListening();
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
