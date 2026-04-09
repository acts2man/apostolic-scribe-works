import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, Square, Play, Pause, Loader2, Sparkles, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface AudioRecorderProps {
  onTranscriptReady?: (transcript: string) => void;
  onTurnIntoSermon?: (transcript: string) => void;
  showTurnIntoSermon?: boolean;
  compact?: boolean;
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

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      stopRecognition();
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
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setIsPaused(false);
      setDuration(0);
      setTranscript("");
      setAudioUrl(null);
      setAudioBlob(null);

      // Start timer
      timerRef.current = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);

      // Start speech recognition if available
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
          // Restart if still recording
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
      {/* Recording controls */}
      <div className="flex items-center gap-3">
        {!isRecording && !audioUrl && (
          <Button
            onClick={startRecording}
            className="gap-2 bg-destructive/90 hover:bg-destructive text-destructive-foreground"
            size={compact ? "sm" : "default"}
          >
            <Mic className="h-4 w-4" />
            Record Message Idea
          </Button>
        )}

        {isRecording && (
          <>
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive" />
              </span>
              <span className="text-sm font-medium text-foreground">{formatTime(duration)}</span>
            </div>
            <Button onClick={stopRecording} variant="outline" size="sm" className="gap-1.5">
              <Square className="h-3.5 w-3.5" /> Stop
            </Button>
            {isTranscribing && (
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" /> Transcribing…
              </span>
            )}
          </>
        )}

        {audioUrl && !isRecording && (
          <div className="flex items-center gap-2">
            <Button onClick={togglePlayback} variant="outline" size="sm" className="gap-1.5">
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? "Pause" : "Play"}
            </Button>
            <span className="text-xs text-muted-foreground">{formatTime(duration)}</span>
            <Button onClick={resetRecording} variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5" /> New Recording
            </Button>
          </div>
        )}
      </div>

      {/* Transcript */}
      {(isRecording || hasTranscript) && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Transcribed Message Idea
          </label>
          <Textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={isRecording ? "Speak your message idea… transcription appears here" : "Edit your transcript…"}
            className="min-h-[120px] bg-muted/30 border-border text-sm leading-relaxed"
          />
          {!isRecording && hasTranscript && (
            <p className="text-xs text-muted-foreground">You can edit the transcript before using it.</p>
          )}
        </div>
      )}

      {/* Actions */}
      {!isRecording && hasTranscript && (
        <div className="flex flex-wrap gap-2">
          {showTurnIntoSermon && onTurnIntoSermon && (
            <Button
              onClick={() => onTurnIntoSermon(transcript)}
              className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90"
            >
              <Sparkles className="h-4 w-4" /> Turn Into Sermon
            </Button>
          )}
          {onTranscriptReady && (
            <Button
              variant="outline"
              onClick={() => onTranscriptReady(transcript)}
              className="gap-1.5"
            >
              Use Transcript
            </Button>
          )}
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
