import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, Square, Play, Pause, Loader2, Sparkles, RotateCcw, FileText, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface AudioRecorderProps {
  onTranscriptReady?: (transcript: string) => void;
  onTurnIntoSermon?: (transcript: string) => void;
  showTurnIntoSermon?: boolean;
  compact?: boolean;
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

      // Draw waveform
      ctx.lineWidth = 2;
      ctx.strokeStyle = "hsl(38, 65%, 48%)"; // gold accent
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

      // Draw bar visualization underneath
      analyser.getByteFrequencyData(dataArray);
      const barCount = 40;
      const barWidth = w / barCount;
      const step = Math.floor(bufferLength / barCount);

      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i * step] / 255;
        const barHeight = value * h * 0.6;
        const barX = i * barWidth + barWidth * 0.15;
        const barW = barWidth * 0.7;

        ctx.fillStyle = `hsla(38, 65%, 48%, ${0.3 + value * 0.5})`;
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
      className="w-full h-[60px] rounded-lg bg-muted/30"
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
  const [isPaused, setIsPaused] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcript, setTranscript] = useState("");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      stopRecognition();
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, [audioUrl]);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Set up audio analyser for waveform
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioContextRef.current = audioContext;
      setAnalyserNode(analyser);

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        stream.getTracks().forEach(t => t.stop());
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        setAnalyserNode(null);
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);
      setTranscript("");
      setAudioUrl(null);
      setAudioBlob(null);

      timerRef.current = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        let finalTranscript = "";

        recognition.onresult = (event: any) => {
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const t = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += t + " ";
            } else {
              interim = t;
            }
          }
          setTranscript(finalTranscript + interim);
        };

        recognition.onerror = () => {};
        recognition.onend = () => {
          if (mediaRecorderRef.current?.state === "recording") {
            try { recognition.start(); } catch {}
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
        setIsTranscribing(true);
      }
    } catch (err: any) {
      console.error("Microphone access denied:", err);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    stopRecognition();
    setIsRecording(false);
    setIsPaused(false);
    setIsTranscribing(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, [stopRecognition]);

  const resetRecording = useCallback(() => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
    setTranscript("");
    setDuration(0);
    setIsPlaying(false);
  }, [audioUrl]);

  const togglePlayback = useCallback(() => {
    if (!audioUrl) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.onended = () => setIsPlaying(false);
    }
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  }, [audioUrl, isPlaying]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const hasTranscript = transcript.trim().length > 0;

  return (
    <div className={cn("space-y-4", compact && "space-y-3")}>
      {/* Not recording, no audio — show start button */}
      {!isRecording && !audioUrl && !hasTranscript && (
        <div className="text-center py-6 space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <Mic className="h-7 w-7 text-destructive" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Speak your message idea</p>
            <p className="text-xs text-muted-foreground mt-1">
              Record your burden, and we'll transcribe it so you can develop it into a full sermon.
            </p>
          </div>
          <Button
            onClick={startRecording}
            className="gap-2 bg-destructive/90 hover:bg-destructive text-destructive-foreground"
            size={compact ? "sm" : "default"}
          >
            <Mic className="h-4 w-4" />
            Start Recording
          </Button>
        </div>
      )}

      {/* Active recording with waveform */}
      {isRecording && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive" />
              </span>
              <span className="text-sm font-semibold text-destructive">Recording</span>
              <span className="text-sm font-mono text-muted-foreground">{formatTime(duration)}</span>
            </div>
            <Button onClick={stopRecording} variant="destructive" size="sm" className="gap-1.5">
              <Square className="h-3.5 w-3.5" /> Stop Recording
            </Button>
          </div>

          {/* Live waveform */}
          <WaveformVisualizer analyser={analyserNode} />

          {isTranscribing && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Live transcription active…</span>
            </div>
          )}
        </div>
      )}

      {/* Post-recording: playback + clear next steps */}
      {audioUrl && !isRecording && (
        <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Recording Complete</p>
            <span className="text-xs text-muted-foreground font-mono">{formatTime(duration)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={togglePlayback} variant="outline" size="sm" className="gap-1.5">
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? "Pause" : "Play Back"}
            </Button>
            <Button onClick={resetRecording} variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5" /> Record Again
            </Button>
          </div>
        </div>
      )}

      {/* Transcript area */}
      {(isRecording || audioUrl || hasTranscript) && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {isRecording ? "Live Transcription" : "Your Transcribed Message Idea"}
          </label>
          <Textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={isRecording ? "Speak your message idea… words appear here as you talk" : "Type or edit your message idea here…"}
            className="min-h-[120px] bg-muted/30 border-border text-sm leading-relaxed"
          />
          {!isRecording && (
            <p className="text-xs text-muted-foreground">
              ✏️ {hasTranscript ? "You can edit the transcript above before using it." : "No speech was detected — type your idea above instead."}
            </p>
          )}
        </div>
      )}

      {/* Clear next-step actions — always show after recording */}
      {!isRecording && (audioUrl || hasTranscript) && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            What would you like to do?
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {showTurnIntoSermon && onTurnIntoSermon && (
              <Button
                onClick={() => onTurnIntoSermon(transcript)}
                disabled={!hasTranscript}
                className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 h-auto py-3 flex-col items-start"
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  <span className="font-semibold">Turn Into Sermon</span>
                </div>
                <span className="text-xs opacity-80 font-normal">
                  Generate a structured sermon from your spoken idea
                </span>
              </Button>
            )}
            {onTranscriptReady && (
              <Button
                variant="outline"
                onClick={() => onTranscriptReady(transcript)}
                disabled={!hasTranscript}
                className="gap-2 h-auto py-3 flex-col items-start"
              >
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="font-semibold">Save to Knowledge Base</span>
                </div>
                <span className="text-xs text-muted-foreground font-normal">
                  Store this transcript for future reference
                </span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Browser support note */}
      {!("webkitSpeechRecognition" in window || "SpeechRecognition" in window) && (
        <p className="text-xs text-muted-foreground">
          Live transcription works best in Chrome or Edge. Audio recording is available in all browsers.
        </p>
      )}
    </div>
  );
}
