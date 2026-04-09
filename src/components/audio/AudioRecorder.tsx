import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, Square, Loader2, Sparkles, RotateCcw, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type BrowserSpeechRecognition = any;

interface AudioRecorderProps {
  onTranscriptReady?: (transcript: string) => void;
  onTurnIntoSermon?: (transcript: string) => void;
  showTurnIntoSermon?: boolean;
  compact?: boolean;
}

function getPreferredAudioMimeType() {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }

  if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) return "audio/webm;codecs=opus";
  if (MediaRecorder.isTypeSupported("audio/mp4")) return "audio/mp4";
  if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";

  return undefined;
}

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
      analyser.getByteTimeDomainData(dataArray);

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.lineWidth = 2;
      ctx.strokeStyle = "hsl(var(--accent))";
      ctx.beginPath();

      const sliceWidth = w / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * h) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }

      ctx.lineTo(w, h / 2);
      ctx.stroke();

      analyser.getByteFrequencyData(dataArray);
      const barCount = 40;
      const barWidth = w / barCount;
      const step = Math.max(1, Math.floor(bufferLength / barCount));

      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i * step] / 255;
        const barHeight = value * h * 0.6;
        const barX = i * barWidth + barWidth * 0.15;
        const barW = barWidth * 0.7;

        ctx.fillStyle = `hsla(var(--accent) / ${0.3 + value * 0.5})`;
        ctx.fillRect(barX, h - barHeight, barW, barHeight);
        ctx.fillRect(barX, 0, barW, barHeight * 0.3);
      }
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [analyser]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={60}
      className="h-[60px] w-full rounded-lg bg-muted/30"
    />
  );
}

export default function AudioRecorder({
  onTranscriptReady,
  onTurnIntoSermon,
  showTurnIntoSermon = true,
  compact = false,
}: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [duration, setDuration] = useState(0);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [transcriptionError, setTranscriptionError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const shouldRestartRecognitionRef = useRef(false);
  const finalTranscriptRef = useRef("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingRequestedRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  const cleanupAudioContext = useCallback(() => {
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setAnalyserNode(null);
  }, []);

  const cleanupMediaStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const stopRecognition = useCallback(() => {
    shouldRestartRecognitionRef.current = false;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;

    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.stop();
      } catch {}
    }
  }, []);

  useEffect(() => {
    return () => {
      recordingRequestedRef.current = false;
      clearTimer();
      stopRecognition();
      cleanupMediaStream();
      cleanupAudioContext();
      resetPlayback();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl, clearTimer, cleanupAudioContext, cleanupMediaStream, resetPlayback, stopRecognition]);

  const startRecording = useCallback(async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    let recognition: BrowserSpeechRecognition | null = null;

    setTranscriptionError(null);
    setTranscript("");
    finalTranscriptRef.current = "";
    setDuration(0);
    clearTimer();
    resetPlayback();
    recordingRequestedRef.current = true;
    setAudioUrl((previousUrl) => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      return null;
    });

    if (SpeechRecognition) {
      recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || "en-US";
      shouldRestartRecognitionRef.current = true;

      recognition.onresult = (event: any) => {
        let interimTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const nextText = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalTranscriptRef.current += `${nextText} `;
          } else {
            interimTranscript = nextText;
          }
        }

        setTranscript(`${finalTranscriptRef.current}${interimTranscript}`.trim());
        setTranscriptionError(null);
      };

      recognition.onerror = (event: any) => {
        if (event?.error === "no-speech") {
            setTranscriptionError(
              "Your audio is still being recorded, but live transcription did not capture speech. Finish recording, then type your message below.",
            );
          return;
        }

        shouldRestartRecognitionRef.current = false;
        setIsTranscribing(false);

        if (event?.error === "not-allowed" || event?.error === "service-not-allowed") {
            setTranscriptionError(
              "This browser blocked live transcription. You can still finish recording, then review the audio and type your message below.",
            );
          return;
        }

        if (event?.error === "audio-capture") {
            setTranscriptionError(
              "Your microphone is recording, but live transcription could not listen to it. Finish recording, then use the audio controls and type your message below.",
            );
          return;
        }

          setTranscriptionError(
            "Live transcription is not available in this browser right now. Keep recording, then tap Stop to review the audio and type your message below.",
          );
      };

      recognition.onend = () => {
        if (shouldRestartRecognitionRef.current && recordingRequestedRef.current) {
          try {
            recognition?.start();
            setIsTranscribing(true);
          } catch (error: any) {
            shouldRestartRecognitionRef.current = false;
            setIsTranscribing(false);
            setTranscriptionError(
              error?.name === "NotAllowedError"
                ? "This browser blocked live transcription after recording started. Finish recording, then type your message below."
                : "Live transcription stopped unexpectedly. Finish recording, then review the audio and type your message below.",
            );
          }
        } else {
          setIsTranscribing(false);
        }
      };

      recognitionRef.current = recognition;
    }

    try {
      const streamPromise = navigator.mediaDevices.getUserMedia({ audio: true });

      if (recognition) {
        try {
          recognition.start();
          setIsTranscribing(true);
        } catch (error: any) {
          shouldRestartRecognitionRef.current = false;
          setTranscriptionError(
            error?.name === "NotAllowedError"
              ? "Transcription could not start because the browser blocked speech recognition."
              : "Live transcription is not available in this browser right now. Keep recording, then tap Stop to review the audio and type your message below.",
          );
        }
      } else {
        setTranscriptionError("Live transcription is not supported in this browser. You can still record audio and type your message below.");
      }

      const stream = await streamPromise;
      streamRef.current = stream;

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioContextRef.current = audioContext;
      setAnalyserNode(analyser);

      const preferredMimeType = getPreferredAudioMimeType();
      const mediaRecorder = new MediaRecorder(stream, preferredMimeType ? { mimeType: preferredMimeType } : undefined);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        recordingRequestedRef.current = false;
        const blob = new Blob(chunksRef.current, { type: mediaRecorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        cleanupMediaStream();
        cleanupAudioContext();
      };

      mediaRecorder.start(1000);
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setDuration((previous) => previous + 1);
      }, 1000);
    } catch (error: any) {
      recordingRequestedRef.current = false;
      clearTimer();
      stopRecognition();
      cleanupMediaStream();
      cleanupAudioContext();
      setIsRecording(false);
      setIsTranscribing(false);
      setTranscriptionError(
        error?.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow microphone access and try again."
          : error?.name === "NotFoundError"
            ? "No microphone was found on this device."
            : "Could not start recording. Please try again.",
      );
      console.error("Microphone access error:", error);
    }
  }, [clearTimer, cleanupAudioContext, cleanupMediaStream, resetPlayback, stopRecognition]);

  const stopRecording = useCallback(() => {
    shouldRestartRecognitionRef.current = false;
    recordingRequestedRef.current = false;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }

    stopRecognition();
    clearTimer();
    setIsRecording(false);
    setIsTranscribing(false);
  }, [clearTimer, stopRecognition]);

  const resetRecording = useCallback(() => {
    setAudioUrl((previousUrl) => {
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      return null;
    });
    setTranscript("");
    finalTranscriptRef.current = "";
    setDuration(0);
    setTranscriptionError(null);
    resetPlayback();
  }, [resetPlayback]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const hasTranscript = transcript.trim().length > 0;
  const transcriptLabel = isRecording
    ? "Live Transcription"
    : hasTranscript
      ? "Your Transcribed Message Idea"
      : "Your Message Idea";
  const transcriptHelperText = hasTranscript
    ? "You can edit the message above before using it."
    : transcriptionError
      ? "Live transcription was not available in this browser. Use the audio controls above, then type your message idea here."
      : "No speech was detected — type your message above instead.";

  return (
    <div className={cn("space-y-4", compact && "space-y-3")}>
      {!isRecording && !audioUrl && !hasTranscript && (
        <div className="space-y-4 py-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
            <Mic className="h-7 w-7 text-destructive" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Speak your message idea</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Record your burden, and we'll transcribe it so you can develop it into a full sermon.
            </p>
          </div>
          <Button
            onClick={startRecording}
            className="gap-2 bg-destructive/90 text-destructive-foreground hover:bg-destructive"
            size={compact ? "sm" : "default"}
          >
            <Mic className="h-4 w-4" />
            Start Recording
          </Button>
        </div>
      )}

      {isRecording && (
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
              <Square className="h-3.5 w-3.5" /> Stop Recording
            </Button>
          </div>

          <WaveformVisualizer analyser={analyserNode} />

          {isTranscribing && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Live transcription active…</span>
            </div>
          )}

          {transcriptionError && (
            <p className="text-xs text-destructive">{transcriptionError}</p>
          )}
        </div>
      )}

      {audioUrl && !isRecording && (
        <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Recording Complete</p>
            <span className="font-mono text-xs text-muted-foreground">{formatTime(duration)}</span>
          </div>
          <div className="overflow-hidden rounded-md border border-border bg-background">
            <audio ref={audioRef} controls preload="metadata" src={audioUrl} className="block w-full" />
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={resetRecording} variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5" /> Record Again
            </Button>
          </div>
        </div>
      )}

      {(isRecording || audioUrl || hasTranscript) && (
        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {transcriptLabel}
          </label>
          <Textarea
            value={transcript}
            onChange={(event) => setTranscript(event.target.value)}
            placeholder={isRecording ? "Speak your message idea… words appear here as you talk" : "Type or edit your message idea here…"}
            className="min-h-[120px] border-border bg-muted/30 text-sm leading-relaxed"
          />
          {!isRecording && (
            <p className={cn("text-xs", hasTranscript || transcriptionError ? "text-muted-foreground" : "text-destructive")}>
              ✏️ {transcriptHelperText}
            </p>
          )}
        </div>
      )}

      {!isRecording && (audioUrl || hasTranscript) && (
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            What would you like to do?
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {showTurnIntoSermon && onTurnIntoSermon && (
              <Button
                onClick={() => onTurnIntoSermon(transcript)}
                disabled={!hasTranscript}
                className="h-auto flex-col items-start gap-2 py-3 text-left"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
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
                disabled={!hasTranscript}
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
      )}

      {!("webkitSpeechRecognition" in window || "SpeechRecognition" in window) && (
        <p className="text-xs text-muted-foreground">
          Live transcription works best in Chrome or Edge. Audio recording is available in all browsers.
        </p>
      )}
    </div>
  );
}
