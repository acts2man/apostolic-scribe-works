import { useState, useRef, useCallback } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface MicButtonProps {
  onTranscript: (text: string) => void;
  className?: string;
  size?: "sm" | "default" | "icon";
}

export default function MicButton({ onTranscript, className, size = "icon" }: MicButtonProps) {
  const [status, setStatus] = useState<"idle" | "listening" | "processing">("idle");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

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
        // Stop mic stream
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

      recorder.start(1000); // collect in 1s chunks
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
  }, []);

  const toggle = () => {
    if (status === "listening") {
      stopAndTranscribe();
    } else if (status === "idle") {
      startListening();
    }
  };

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
