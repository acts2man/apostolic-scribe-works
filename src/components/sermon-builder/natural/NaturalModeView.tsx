import { useState, useRef, useCallback } from "react";
import { BookOpen, MessageSquare, Heart, ScrollText, Lightbulb, ChevronDown, ChevronUp, Mic, Square, Loader2, HelpCircle, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import MicButton from "@/components/ui/MicButton";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import HowToSeedPanel from "@/components/sermon-builder/HowToSeedPanel";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export type InputTag = "topic" | "scripture" | "burden" | "story" | "previous";

interface NaturalModeViewProps {
  onBuildFromThis: (data: NaturalModeData) => void;
  onPreviewOpening: (data: NaturalModeData) => void;
  onLoadPrevious: () => void;
  isLoading: boolean;
  isPreviewLoading: boolean;
}

export interface NaturalModeData {
  mainInput: string;
  title: string;
  scripture: string;
  audience: string;
  notes: string;
  inputTag: InputTag | null;
}

const inputTags: { key: InputTag; label: string; icon: React.ElementType }[] = [
  { key: "topic", label: "Topic", icon: Lightbulb },
  { key: "scripture", label: "Scripture", icon: BookOpen },
  { key: "burden", label: "Burden", icon: Heart },
  { key: "story", label: "Story", icon: MessageSquare },
  { key: "previous", label: "Previous Message", icon: ScrollText },
];

const placeholderExamples = [
  "The blood still works",
  "Walking by faith when nothing makes sense",
  "James 1 and overcoming temptation",
  "A burden about spiritual drift",
  "Build from my last message on holiness",
];

export default function NaturalModeView({
  onBuildFromThis,
  onPreviewOpening,
  onLoadPrevious,
  isLoading,
  isPreviewLoading,
}: NaturalModeViewProps) {
  const [mainInput, setMainInput] = useState("");
  const [title, setTitle] = useState("");
  const [scripture, setScripture] = useState("");
  const [audience, setAudience] = useState("");
  const [notes, setNotes] = useState("");
  const [inputTag, setInputTag] = useState<InputTag | null>(null);
  const [showOptional, setShowOptional] = useState(false);
  const [showSeedHelp, setShowSeedHelp] = useState(false);
  const [placeholderIdx] = useState(() => Math.floor(Math.random() * placeholderExamples.length));

  // Voice recording state
  const [recordingStatus, setRecordingStatus] = useState<"idle" | "recording" | "processing">("idle");
  const [recordingDuration, setRecordingDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const startRecording = useCallback(async () => {
    setRecordingDuration(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredMime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(
        (m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)
      );
      const recorder = new MediaRecorder(stream, preferredMime ? { mimeType: preferredMime } : undefined);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setRecordingStatus("processing");

        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(",")[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const { data, error } = await invokeEdgeFunction("transcribe-audio", { audioBase64: base64, mimeType }, TIMEOUT.TRANSCRIPTION);

          if (error) throw error;
          if (data?.transcript) {
            setMainInput((prev) => prev ? prev + "\n\n" + data.transcript : data.transcript);
          }
        } catch (err) {
          console.error("[VoiceCapture] Transcription failed:", err);
        }
        setRecordingStatus("idle");
      };

      recorder.start(1000);
      setRecordingStatus("recording");
      timerRef.current = setInterval(() => setRecordingDuration((p) => p + 1), 1000);
    } catch (err: any) {
      console.error("[VoiceCapture] Mic error:", err);
      setRecordingStatus("idle");
    }
  }, []);

  const hasInput = mainInput.trim().length > 0;

  const getData = (): NaturalModeData => ({
    mainInput: mainInput.trim(),
    title: title.trim(),
    scripture: scripture.trim(),
    audience: audience.trim(),
    notes: notes.trim(),
    inputTag,
  });

  const handleTagClick = (key: InputTag) => {
    if (key === "previous") {
      onLoadPrevious();
      return;
    }
    setInputTag(inputTag === key ? null : key);
  };

  return (
    <>
    <div className="animate-fade-in">
      {/* ─── HERO ─── */}
      <div className="relative isolate flex min-h-[480px] w-full flex-col items-center justify-center overflow-hidden bg-charcoal-black -mx-4 md:-mx-6 lg:-mx-8 -mt-6">
        <div className="absolute inset-0 bg-charcoal-black" />

        <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center space-y-5 px-6 py-16 text-center">
          <h1 className="text-3xl font-bold tracking-tight leading-tight text-warm-white md:text-4xl lg:text-[44px]">
            Start With What You Have
          </h1>
          <p className="max-w-lg text-sm text-warm-white/40 md:text-base leading-relaxed">
            Drop in a title, scripture, burden, story, or message idea. Ministry OS will interpret the burden and begin building from your voice profile.
          </p>

          {/* ─── MAIN INPUT CARD ─── */}
          <div className="w-full mt-6">
            <div className="relative group">
              <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-b from-warm-white/[0.08] via-warm-white/[0.04] to-transparent pointer-events-none" />

              <div className="relative rounded-2xl bg-charcoal-black border border-warm-white/[0.06] shadow-[0_4px_32px_hsl(var(--charcoal-black)/0.5)]">
                {/* Label */}
                <div className="px-5 pt-5 pb-1">
                  <label className="text-xs font-medium uppercase tracking-[0.15em] text-warm-white/30">
                    What's on your heart?
                  </label>
                </div>

                {/* Textarea */}
                <textarea
                  value={mainInput}
                  onChange={(e) => setMainInput(e.target.value)}
                  placeholder={placeholderExamples[placeholderIdx]}
                  rows={4}
                  className={cn(
                    "w-full px-5 pt-2 pb-4 resize-none border-none bg-transparent",
                    "text-warm-white/90 text-[15px] leading-relaxed",
                    "focus:outline-none focus:ring-0",
                    "placeholder:text-warm-white/20"
                  )}
                />

                {/* Mic + Input type chips */}
                <div className="px-5 pb-4">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Mic button */}
                    {recordingStatus === "idle" && (
                      <button
                        onClick={startRecording}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all duration-200 text-warm-white/30 border border-warm-white/[0.06] hover:text-accent hover:border-accent/30"
                        title="Speak your message"
                      >
                        <Mic className="h-3 w-3" />
                        Speak
                      </button>
                    )}
                    {recordingStatus === "recording" && (
                      <button
                        onClick={stopRecording}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-destructive/20 text-destructive border border-destructive/30 animate-pulse"
                      >
                        <Square className="h-3 w-3" />
                        Stop {formatTime(recordingDuration)}
                      </button>
                    )}
                    {recordingStatus === "processing" && (
                      <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-accent border border-accent/20">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Transcribing…
                      </span>
                    )}
                    {inputTags.map((tag) => (
                      <button
                        key={tag.key}
                        onClick={() => handleTagClick(tag.key)}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all duration-200",
                          inputTag === tag.key
                            ? "bg-accent/20 text-accent border border-accent/30"
                            : "text-warm-white/30 border border-warm-white/[0.06] hover:text-warm-white/50 hover:border-warm-white/[0.12]"
                        )}
                      >
                        <tag.icon className="h-3 w-3" />
                        {tag.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ─── INLINE HELPER ─── */}
          <button
            onClick={() => setShowSeedHelp(true)}
            className="flex items-center gap-1.5 text-[11px] text-warm-white/30 hover:text-accent transition-colors"
          >
            <HelpCircle className="h-3 w-3" />
            For the best build, include: topic, scripture, burden, truth, tension, direction, outcome, and tone.
          </button>

          {/* ─── OPTIONAL FIELDS (collapsible) ─── */}
          <div className="w-full max-w-2xl">
            <button
              onClick={() => setShowOptional(!showOptional)}
              className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.15em] text-warm-white/25 hover:text-warm-white/40 transition-colors mx-auto"
            >
              {showOptional ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              Optional details
            </button>

            {showOptional && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-warm-white/30 uppercase tracking-wider">Title</label>
                  <div className="relative">
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Optional message title"
                      className="bg-warm-white/[0.04] border-warm-white/[0.08] text-warm-white/80 text-sm placeholder:text-warm-white/15 h-10 rounded-xl pr-9"
                    />
                    <MicButton onTranscript={(t) => setTitle(prev => prev ? prev + " " + t : t)} className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-warm-white/30" size="sm" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-warm-white/30 uppercase tracking-wider">Anchor Scripture</label>
                  <Input
                    value={scripture}
                    onChange={(e) => setScripture(e.target.value)}
                    placeholder="e.g., James 1:2-4"
                    className="bg-warm-white/[0.04] border-warm-white/[0.08] text-warm-white/80 text-sm placeholder:text-warm-white/15 h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-warm-white/30 uppercase tracking-wider">Audience</label>
                  <div className="relative">
                    <Input
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      placeholder="e.g., Sunday morning, Youth"
                      className="bg-warm-white/[0.04] border-warm-white/[0.08] text-warm-white/80 text-sm placeholder:text-warm-white/15 h-10 rounded-xl pr-9"
                    />
                    <MicButton onTranscript={(t) => setAudience(prev => prev ? prev + " " + t : t)} className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-warm-white/30" size="sm" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-warm-white/30 uppercase tracking-wider">Notes</label>
                  <div className="relative">
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Anything else to consider"
                      className="bg-warm-white/[0.04] border-warm-white/[0.08] text-warm-white/80 text-sm placeholder:text-warm-white/15 h-10 rounded-xl pr-9"
                    />
                    <MicButton onTranscript={(t) => setNotes(prev => prev ? prev + " " + t : t)} className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-warm-white/30" size="sm" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ─── ACTION BUTTONS ─── */}
          {hasInput && (
            <div className="flex items-center gap-3 pt-2 animate-fade-in">
              <Button
                onClick={() => onBuildFromThis(getData())}
                disabled={isLoading}
                className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90 px-8 h-12 rounded-xl text-sm font-semibold shadow-[0_4px_20px_hsl(43_56%_52%/0.3)]"
              >
                {isLoading ? (
                  <div className="h-4 w-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
                ) : (
                  <Lightbulb className="w-4 h-4" />
                )}
                Build From This
              </Button>
              <Button
                onClick={() => onPreviewOpening(getData())}
                disabled={isPreviewLoading || isLoading}
                variant="outline"
                className="gap-2 border-warm-white/[0.2] text-warm-white/80 bg-warm-white/[0.04] hover:text-warm-white hover:border-warm-white/[0.3] hover:bg-warm-white/[0.08] px-6 h-12 rounded-xl text-sm font-medium"
              >
                {isPreviewLoading ? (
                  <div className="h-4 w-4 border-2 border-warm-white/30 border-t-warm-white/70 rounded-full animate-spin" />
                ) : (
                  <BookOpen className="w-4 h-4" />
                )}
                Preview Opening First
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>

    {/* ─── SEED HELP DRAWER ─── */}
    {showSeedHelp && (
      <div className="fixed inset-0 z-50 flex justify-end">
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowSeedHelp(false)} />
        <div className="relative w-full max-w-md bg-card border-l border-border shadow-2xl overflow-y-auto animate-fade-in">
          <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-card border-b border-border">
            <span className="text-sm font-semibold text-foreground">Seed Guide</span>
            <button onClick={() => setShowSeedHelp(false)} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="px-6 py-6">
            <HowToSeedPanel />
          </div>
        </div>
      </div>
    )}
    </>
  );
}
