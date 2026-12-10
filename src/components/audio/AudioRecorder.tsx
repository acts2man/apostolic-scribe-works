import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, Square, Loader2, ArrowRight, RotateCcw, FileText, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface AudioRecorderProps {
  onTranscriptReady?: (transcript: string) => void;
  onTurnIntoSermon?: (transcript: string) => void;
  showTurnIntoSermon?: boolean;
  compact?: boolean;
}

type RecordingStatus = "idle" | "recording" | "processing" | "ready" | "error";

function WaveformVisualizer({ analyser }: { analyser: AnalyserNode | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    if (!analyser || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const barCount = 40;
      const barWidth = w / barCount;
      const step = Math.max(1, Math.floor(bufferLength / barCount));

      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i * step] / 255;
        const barHeight = value * h * 0.8;
        const barX = i * barWidth + barWidth * 0.15;
        const barW = barWidth * 0.7;
        ctx.fillStyle = `hsla(var(--accent) / ${0.3 + value * 0.5})`;
        ctx.fillRect(barX, h - barHeight, barW, barHeight);
      }
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [analyser]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={48}
      className="h-12 w-full rounded-lg bg-muted/30"
    />
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Strip the data:...;base64, prefix
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export default function AudioRecorder({
  onTranscriptReady,
  onTurnIntoSermon,
  showTurnIntoSermon = true,
  compact = false,
}: AudioRecorderProps) {
  const [status, setStatus] = useState<RecordingStatus>("idle");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [duration, setDuration] = useState(0);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveNote, setLiveNote] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioBlobRef = useRef<Blob | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cleanupAudio = useCallback(() => {
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setAnalyserNode(null);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      cleanupAudio();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl, clearTimer, cleanupAudio]);

  const transcribeAudio = useCallback(async (blob: Blob, mimeType: string) => {
    console.log("[VoiceCapture] Starting backend transcription, blob size:", blob.size);
    setStatus("processing");
    setErrorMessage(null);

    try {
      const audioBase64 = await blobToBase64(blob);
      console.log("[VoiceCapture] Audio converted to base64, length:", audioBase64.length);

      const { data, error } = await invokeEdgeFunction("transcribe-audio", { audioBase64, mimeType }, TIMEOUT.TRANSCRIPTION);

      if (error) {
        console.error("[VoiceCapture] Transcription error:", error);
        throw new Error(error.message || "Transcription failed");
      }

      console.log("[VoiceCapture] Transcription response:", data);

      if (data?.noSpeech) {
        setStatus("ready");
        setErrorMessage("No speech was detected in the recording. You can type your message below.");
        return;
      }

      if (data?.transcript) {
        console.log("[VoiceCapture] Transcript inserted into field, length:", data.transcript.length);
        setTranscript(data.transcript);
        setStatus("ready");
      } else {
        throw new Error("No transcript returned");
      }
    } catch (err: any) {
      console.error("[VoiceCapture] Transcription failed:", err);
      setStatus("error");
      setErrorMessage("We couldn't transcribe this recording. You can try again or type your message below.");
    }
  }, []);

  const startRecording = useCallback(async () => {
    console.log("[VoiceCapture] Recording started");
    setErrorMessage(null);
    setLiveNote(null);
    setTranscript("");
    setDuration(0);
    clearTimer();
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    audioBlobRef.current = null;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Set up visualizer
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioContextRef.current = audioContext;
      setAnalyserNode(analyser);

      // Set up recorder
      const preferredMime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(
        (m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)
      );
      const mediaRecorder = new MediaRecorder(stream, preferredMime ? { mimeType: preferredMime } : undefined);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        console.log("[VoiceCapture] Audio blob created, size:", blob.size, "type:", mimeType);
        audioBlobRef.current = blob;
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        cleanupAudio();

        // Automatically transcribe
        transcribeAudio(blob, mimeType);
      };

      mediaRecorder.start(1000);
      setStatus("recording");

      timerRef.current = setInterval(() => {
        setDuration((p) => p + 1);
      }, 1000);

      // Check for live transcription availability (informational only)
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SR) {
        setLiveNote("We'll transcribe your recording after you stop.");
      }
    } catch (err: any) {
      console.error("[VoiceCapture] Mic access error:", err);
      cleanupAudio();
      clearTimer();
      setStatus("error");
      setErrorMessage(
        err?.name === "NotAllowedError"
          ? "Microphone access was blocked. Please allow microphone access and try again."
          : err?.name === "NotFoundError"
            ? "No microphone was found on this device."
            : "Could not start recording. Please try again."
      );
    }
  }, [clearTimer, cleanupAudio, transcribeAudio]);

  const stopRecording = useCallback(() => {
    console.log("[VoiceCapture] Recording stopped");
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    clearTimer();
    // Status will be set to "processing" by the onstop handler -> transcribeAudio
  }, [clearTimer]);

  const retryTranscription = useCallback(() => {
    if (audioBlobRef.current) {
      transcribeAudio(audioBlobRef.current, audioBlobRef.current.type);
    }
  }, [transcribeAudio]);

  const resetAll = useCallback(() => {
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setTranscript("");
    setDuration(0);
    setStatus("idle");
    setErrorMessage(null);
    setLiveNote(null);
    audioBlobRef.current = null;
  }, []);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const hasText = transcript.trim().length > 0;

  const statusLabel: Record<RecordingStatus, string> = {
    idle: "Ready to record",
    recording: "Recording…",
    processing: "Processing your speech…",
    ready: "Transcript ready",
    error: "Something went wrong",
  };

  return (
    <div className={cn("space-y-4", compact && "space-y-3")}>
      {/* IDLE STATE */}
      {status === "idle" && (
        <div className="space-y-4 py-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Mic className="h-7 w-7 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Speak your message idea</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Record your burden, and we'll transcribe it so you can develop it into a full sermon.
            </p>
          </div>
          <Button
            onClick={startRecording}
            className="gap-2"
            size={compact ? "sm" : "default"}
          >
            <Mic className="h-4 w-4" />
            Start Recording
          </Button>
        </div>
      )}

      {/* RECORDING STATE */}
      {status === "recording" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-destructive" />
              </span>
              <span className="text-sm font-semibold text-destructive">Recording</span>
              <span className="font-mono text-sm text-muted-foreground">{formatTime(duration)}</span>
            </div>
            <Button onClick={stopRecording} variant="destructive" size="sm" className="gap-1.5">
              <Square className="h-3.5 w-3.5" /> Stop
            </Button>
          </div>
          <WaveformVisualizer analyser={analyserNode} />
          {liveNote && (
            <p className="text-xs text-muted-foreground italic">{liveNote}</p>
          )}
        </div>
      )}

      {/* PROCESSING STATE */}
      {status === "processing" && (
        <div className="space-y-4 py-6 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">Processing your speech…</p>
            <p className="mt-1 text-xs text-muted-foreground">This usually takes a few seconds.</p>
          </div>
          {audioUrl && (
            <div className="mx-auto max-w-sm rounded-md border border-border bg-muted/20 p-2">
              <audio ref={audioRef} controls preload="metadata" src={audioUrl} className="block w-full" />
            </div>
          )}
        </div>
      )}

      {/* READY / ERROR STATE — show audio + transcript */}
      {(status === "ready" || status === "error") && (
        <div className="space-y-4">
          {/* Compact audio playback */}
          {audioUrl && (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2">
              <span className="text-xs font-medium text-muted-foreground">Recording</span>
              <span className="font-mono text-xs text-muted-foreground">{formatTime(duration)}</span>
              <audio ref={audioRef} controls preload="metadata" src={audioUrl} className="block h-8 flex-1" />
              <Button onClick={resetAll} variant="ghost" size="sm" className="gap-1 text-xs text-muted-foreground">
                <RotateCcw className="h-3 w-3" /> New
              </Button>
            </div>
          )}

          {/* Error message */}
          {errorMessage && (
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-sm text-muted-foreground">{errorMessage}</p>
              {status === "error" && audioBlobRef.current && (
                <Button onClick={retryTranscription} variant="outline" size="sm" className="mt-2 gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" /> Try Again
                </Button>
              )}
            </div>
          )}

          {/* Message idea field */}
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Your Message Idea
            </label>
            <Textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Your transcribed message will appear here. You can also type or edit freely…"
              className="min-h-[140px] border-border bg-muted/30 text-sm leading-relaxed"
            />
            <p className="text-xs text-muted-foreground">
              ✏️ You can edit this text before using it.
            </p>
          </div>

          {/* Action buttons */}
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              What would you like to do?
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {showTurnIntoSermon && onTurnIntoSermon && (
                <Button
                  onClick={() => onTurnIntoSermon(transcript)}
                  disabled={!hasText}
                  className="h-auto flex-col items-start gap-2 py-3 text-left"
                >
                  <div className="flex items-center gap-2">
                    <ArrowRight className="h-4 w-4" />
                    <span className="font-semibold">Turn Into Sermon</span>
                  </div>
                  <span className="text-xs font-normal opacity-80">
                    Generate a structured sermon from your spoken idea
                  </span>
                </Button>
              )}
              {onTranscriptReady && (
                <Button
                  variant="outline"
                  onClick={() => onTranscriptReady(transcript)}
                  disabled={!hasText}
                  className="h-auto flex-col items-start gap-2 py-3 text-left"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="font-semibold">Save to Knowledge Base</span>
                  </div>
                  <span className="text-xs font-normal text-muted-foreground">
                    Store this transcript for future reference
                  </span>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
