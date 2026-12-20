import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Flame,
  Send,
  Mic,
  Plus,
  Loader2,
  Volume2,
  VolumeX,
  Square,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { MessageActions } from "@/components/chat/MessageActions";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";
import { useVictoryWalk } from "@/hooks/useVictoryWalk";
import { watchDay } from "@/lib/victoryWall";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** True while waiting for TTS / response — shows thinking dots. */
  pending?: boolean;
  /** True while audio is playing for this message — shows waveform. */
  speaking?: boolean;
  /** True once content should be visible (fade-in). */
  revealed?: boolean;
}

type TtsStatus = "idle" | "loading" | "ready" | "error";

const QUICK_PROMPTS: { label: string; value: string; primary?: boolean }[] = [
  { label: "Teach me something", value: "Teach me something I need today", primary: true },
  { label: "I'm struggling with…", value: "I'm struggling with " },
  { label: "Give me a scripture for…", value: "Give me a scripture for " },
  { label: "Help me understand…", value: "Help me understand " },
];

/**
 * Reading every reply aloud costs the member 1 credit per reply (the tts function), so it is OFF unless the member
 * turns it on (owner, 2026-12-18). "1" here means on. The older key "companion-chat-muted" was written as "0" for
 * everyone on first visit, so it cannot tell a real choice apart and is ignored. Each reply keeps its own Listen button.
 */
const READ_ALOUD_STORAGE_KEY = "companion-chat-read-aloud";
const AUTOPLAY_MAX_CHARS = 1500;
const MANUAL_MAX_CHARS = 3000;
const TTS_TIMEOUT_MS = 12000;
const THINKING_MIN_MS = 500;

export default function CompanionChat({
  section,
  compact = false,
  title,
  onClose,
}: {
  section?: string;
  /** Narrow surfaces (the dock, the overlay) use the compact header at every
   *  width — the two-line desktop header collapses into a column below ~360px. */
  compact?: boolean;
  /** Replaces "Your Companion" so the panel needs only one header, not two. */
  title?: string;
  /** Renders a close control in that single header. */
  onClose?: () => void;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { logConversation } = useVictoryWalk();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [recording, setRecording] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(READ_ALOUD_STORAGE_KEY) !== "1";
  });
  const [ttsStatus, setTtsStatus] = useState<Record<string, TtsStatus>>({});
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Unlock browser autoplay on first user interaction (tap send / quick prompt).
  async function unlockAudio() {
    if (audioUnlockedRef.current) return;
    try {
      const Ctx =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        if (ctx.state === "suspended") await ctx.resume();
        try {
          ctx.close();
        } catch {
          // ignore
        }
      }
      // Also play a silent muted audio element to satisfy stricter browsers.
      const silent = new Audio(
        "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAABIADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDA//////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAASDs90hvAAAAAAAAAAAAAAAAAAAA",
      );
      silent.muted = true;
      try {
        await silent.play();
        silent.pause();
      } catch {
        // ignore
      }
      audioUnlockedRef.current = true;
    } catch {
      // ignore — we'll still try playback on the real audio
    }
  }

  // Persist mute preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(READ_ALOUD_STORAGE_KEY, muted ? "0" : "1");
  }, [muted]);

  // Hydrate last 10 turns from victory_entries — already-known messages are
  // revealed immediately (no fade on history).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("victory_entries")
        .select("id, content, ai_response, created_at, entry_type")
        .eq("user_id", user.id)
        .eq("entry_type", "companion_chat")
        .order("created_at", { ascending: false })
        .limit(10);

      if (cancelled) return;

      const ordered = (data ?? []).slice().reverse();
      const hydratedMessages: ChatMessage[] = [];
      ordered.forEach((row: any) => {
        if (row.content) {
          hydratedMessages.push({
            id: `${row.id}-u`,
            role: "user",
            content: row.content,
            revealed: true,
          });
        }
        if (row.ai_response) {
          hydratedMessages.push({
            id: `${row.id}-a`,
            role: "assistant",
            content: row.ai_response,
            revealed: true,
          });
        }
      });
      setMessages(hydratedMessages);
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Stop any audio on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autoscroll on new message
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Allow other parts of the app (e.g., Victory Home focus cards) to pre-fill
  // or auto-send a message into this chat.
  useEffect(() => {
    function handler(ev: Event) {
      const detail = (ev as CustomEvent).detail as
        | { message?: string; autoSend?: boolean }
        | undefined;
      const text = String(detail?.message ?? "").trim();
      if (!text) return;
      if (detail?.autoSend) {
        void sendMessage(text);
      } else {
        setInput((prev) => (prev ? `${prev} ${text}` : text));
        document.getElementById("companion-input")?.focus();
      }
    }
    window.addEventListener("companion:prefill", handler as EventListener);
    return () => window.removeEventListener("companion:prefill", handler as EventListener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const historyForApi = useMemo(
    () =>
      messages
        .filter((m) => !m.pending && m.content)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content })),
    [messages],
  );

  function stopAudio() {
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = "";
      } catch {
        // ignore
      }
      currentAudioRef.current = null;
    }
    setPlayingId(null);
    setMessages((prev) => prev.map((m) => (m.speaking ? { ...m, speaking: false } : m)));
  }

  async function fetchTtsAudio(messageId: string, text: string): Promise<string | null> {
    if (audioCacheRef.current[messageId]) return audioCacheRef.current[messageId];
    setTtsStatus((s) => ({ ...s, [messageId]: "loading" }));
    try {
      const { data, error } = await invokeEdgeFunction("tts", { text }, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      if (!data?.success || !data?.audio) {
        throw new Error(data?.error || "No audio returned");
      }
      const src = `data:${data.contentType || "audio/mpeg"};base64,${data.audio}`;
      audioCacheRef.current[messageId] = src;
      setTtsStatus((s) => ({ ...s, [messageId]: "ready" }));
      return src;
    } catch (err) {
      console.error("TTS error:", err);
      setTtsStatus((s) => ({ ...s, [messageId]: "error" }));
      return null;
    }
  }

  function revealMessage(messageId: string) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, pending: false, revealed: true, speaking: false } : m,
      ),
    );
  }

  function setSpeaking(messageId: string, speaking: boolean) {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, speaking } : m)),
    );
  }

  /**
   * Manual replay (speaker icon click). Shows the waveform animation while
   * the cached audio plays.
   */
  async function playMessageAudio(messageId: string, text: string, maxChars: number) {
    if (!text || text.length > maxChars) return;
    if (playingId === messageId) {
      stopAudio();
      return;
    }
    stopAudio();

    const src = await fetchTtsAudio(messageId, text);
    if (!src) return;

    const audio = new Audio(src);
    currentAudioRef.current = audio;
    setPlayingId(messageId);
    setSpeaking(messageId, true);

    const cleanup = () => {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
      }
      setPlayingId((curr) => (curr === messageId ? null : curr));
      setSpeaking(messageId, false);
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    try {
      await audio.play();
    } catch {
      cleanup();
    }
  }

  /**
   * New flow for fresh assistant responses:
   *  1. Show thinking dots briefly (>= 500ms).
   *  2. Fetch TTS.
   *  3. When audio is ready: hide dots, show waveform, play audio.
   *  4. When audio ends: hide waveform, fade text in.
   *
   * Fallback (muted, no audio, error, timeout): just fade text in.
   */
  async function revealWithVoice(messageId: string, text: string) {
    const thinkingStart = Date.now();

    // Muted → no TTS, no waveform; reveal after the brief thinking pause.
    if (muted) {
      const elapsed = Date.now() - thinkingStart;
      window.setTimeout(() => revealMessage(messageId), Math.max(0, THINKING_MIN_MS - elapsed));
      return;
    }

    // Race TTS fetch against a timeout so we never get stuck on dots.
    const ttsPromise = fetchTtsAudio(messageId, text);
    const timeoutPromise = new Promise<null>((resolve) =>
      window.setTimeout(() => resolve(null), TTS_TIMEOUT_MS),
    );
    const src = await Promise.race([ttsPromise, timeoutPromise]);

    const elapsed = Date.now() - thinkingStart;
    const remaining = Math.max(0, THINKING_MIN_MS - elapsed);

    if (!src) {
      // No audio → fade in after honoring min thinking time.
      window.setTimeout(() => revealMessage(messageId), remaining);
      return;
    }

    // Wait the remaining min-thinking time, then start audio + waveform.
    await new Promise((r) => window.setTimeout(r, remaining));

    stopAudio();
    const audio = new Audio(src);
    audio.preload = "auto";
    currentAudioRef.current = audio;

    let started = false;
    const startPlayback = async () => {
      if (started) return;
      started = true;
      if (currentAudioRef.current !== audio) return; // superseded

      try {
        await audio.play();
        setPlayingId(messageId);
        // Switch from dots → waveform (text still hidden until audio ends).
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, pending: false, speaking: true } : m,
          ),
        );
      } catch {
        // Autoplay blocked → just fade text in.
        if (currentAudioRef.current === audio) currentAudioRef.current = null;
        revealMessage(messageId);
      }
    };

    audio.addEventListener("canplaythrough", startPlayback, { once: true });
    audio.addEventListener("loadeddata", startPlayback, { once: true });

    audio.onended = () => {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
      }
      setPlayingId((curr) => (curr === messageId ? null : curr));
      // Hide waveform and fade the text in.
      revealMessage(messageId);
    };

    audio.onerror = () => {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
      }
      setPlayingId((curr) => (curr === messageId ? null : curr));
      revealMessage(messageId);
    };

    try {
      audio.load();
    } catch {
      // ignore
    }

    // Safety net: if no ready event fires within timeout, fade text in.
    window.setTimeout(() => {
      if (!started) {
        started = true;
        if (currentAudioRef.current === audio) currentAudioRef.current = null;
        revealMessage(messageId);
      }
    }, TTS_TIMEOUT_MS);
  }

  // An area can hand its log to Michael instead of its form. The area dispatches,
  // the open companion fills its box and focuses, so the person lands mid-sentence
  // rather than on an empty prompt.
  useEffect(() => {
    const onAsk = (e: Event) => {
      const text = (e as CustomEvent<{ text?: string }>).detail?.text;
      if (!text) return;
      setInput(text);
      requestAnimationFrame(() => {
        const el = document.getElementById("companion-input") as HTMLTextAreaElement | null;
        el?.focus();
        el?.setSelectionRange(text.length, text.length);
      });
    };
    window.addEventListener("victory:ask-michael", onAsk);
    return () => window.removeEventListener("victory:ask-michael", onAsk);
  }, []);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    // Unlock audio before any TTS playback can be requested.
    void unlockAudio();
    setInput("");
    setSending(true);

    // Saying how it is to Michael IS the check-in. Once a day, quietly.
    logConversation.mutate(trimmed);

    const userMsg: ChatMessage = {
      id: `local-${Date.now()}-u`,
      role: "user",
      content: trimmed,
      revealed: true,
    };
    const pendingId = `local-${Date.now()}-a`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: pendingId,
        role: "assistant",
        content: "",
        pending: true,
        revealed: false,
      },
    ]);

    try {
      const { data, error } = await invokeEdgeFunction("victory-teach", {
          mode: "chat",
          message: trimmed,
          history: historyForApi,
          // Which Victory section the user is in.
          ...(section ? { section } : {}),
          // "Today" on this device's clock, the same watch day the Wall uses, so
          // Michael can tell which watch is tonight's (the server runs on UTC).
          today: watchDay(new Date()),
        }, TIMEOUT.INTERACTIVE);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const markdown =
        typeof data?.markdown === "string" && data.markdown.trim()
          ? data.markdown
          : "I'm here. Could you say a little more about what's on your heart?";

      // Store full content but keep it hidden (pending=true) until audio is
      // ready to play (or fallback fires). Thinking dots stay visible.
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingId
            ? { ...m, content: markdown, pending: true, revealed: false }
            : m,
        ),
      );

      if (data?.mode === "teaching") {
        qc.invalidateQueries({ queryKey: ["victory-teachings"] });
      }

      // Decide reveal strategy
      if (markdown.length > AUTOPLAY_MAX_CHARS) {
        // Long response: skip TTS auto-play, fade text in after a brief pause.
        window.setTimeout(() => revealMessage(pendingId), THINKING_MIN_MS);
        if (markdown.length <= MANUAL_MAX_CHARS) {
          setTtsStatus((s) => ({ ...s, [pendingId]: s[pendingId] ?? "idle" }));
        }
      } else {
        void revealWithVoice(pendingId, markdown);
      }
    } catch (e: any) {
      const fallback =
        "Something interrupted that response. Try again in a moment.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingId
            ? {
                ...m,
                content: fallback,
                pending: false,
                revealed: true,
                speaking: false,
              }
            : m,
        ),
      );
      toast.error(displayError(e, "Could not reach your companion"));
    } finally {
      setSending(false);
    }
  }

  function handleQuickPrompt(value: string) {
    void unlockAudio();
    if (value.endsWith(" ")) {
      setInput(value);
      const ta = document.getElementById("companion-input") as
        | HTMLTextAreaElement
        | null;
      ta?.focus();
    } else {
      void sendMessage(value);
    }
  }

  function handleNewConversation() {
    stopAudio();
    setMessages([]);
    setTtsStatus({});
    audioCacheRef.current = {};
    toast.success("Started a new conversation");
  }

  function toggleMute() {
    setMuted((prev) => {
      const next = !prev;
      if (next) stopAudio();
      return next;
    });
  }

  function toggleVoice() {
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      toast.error("Voice input isn't supported in this browser");
      return;
    }
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      if (transcript) setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => {
      setRecording(false);
      recognitionRef.current = null;
    };
    rec.onerror = () => {
      setRecording(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = rec;
    setRecording(true);
    rec.start();
  }

  return (
    <Card className="bg-charcoal-black border-accent/25 overflow-hidden flex flex-col">
      {/* Hide horizontal scrollbar on the quick-prompt strip */}
      <style>{`
        .companion-quickprompts::-webkit-scrollbar { display: none; }
        .companion-quickprompts { scrollbar-width: none; -ms-overflow-style: none; }
      `}</style>

      {/* Header — mobile (compact) */}
      <div className={cn("flex items-center justify-between gap-2 px-3 py-3 border-b border-accent/15", !compact && "md:hidden")}>
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={cn(
              "h-8 w-8 rounded-full bg-accent/15 text-accent flex items-center justify-center flex-shrink-0",
              playingId && "animate-pulse",
            )}
          >
            <Flame className="h-4 w-4" />
          </div>
          <span className="text-warm-white font-semibold text-sm truncate">
            {title ?? "Your Companion"}
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={toggleMute}
            className="text-warm-white/65 hover:text-warm-white p-1"
            aria-label={muted ? "Read every reply aloud (1 credit each)" : "Stop reading every reply aloud"}
            title={muted ? "Read every reply aloud (1 credit each)" : "Reading every reply aloud (1 credit each)"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            onClick={handleNewConversation}
            className="text-warm-white/65 hover:text-warm-white p-1"
            aria-label="New conversation"
          >
            <Plus className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="vic-x"
              style={{ width: 34, height: 34 }}
              aria-label="Close Michael"
            >
              <X />
            </button>
          )}
        </div>
      </div>

      {/* Header — desktop (unchanged) */}
      <div className={cn("hidden items-center justify-between gap-3 px-5 py-4 border-b border-accent/15", !compact && "md:flex")}>
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={cn(
              "relative flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent shrink-0 transition-transform",
              playingId && "animate-pulse",
            )}
          >
            <Flame className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-warm-white font-semibold leading-tight">
              Your Companion
            </p>
            <p className="text-[11px] text-warm-white/55 leading-tight mt-0.5">
              Ask anything. Say "teach me something" for a personalized teaching.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleMute}
            className="text-warm-white/65 hover:text-warm-white hover:bg-warm-white/5"
            aria-label={muted ? "Read every reply aloud (1 credit each)" : "Stop reading every reply aloud"}
            title={muted ? "Read every reply aloud (1 credit each)" : "Reading every reply aloud (1 credit each)"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleNewConversation}
            className="text-warm-white/65 hover:text-warm-white hover:bg-warm-white/5"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> New
          </Button>
        </div>
      </div>

      {/* Quick prompts — mobile (horizontally scrollable single row) */}
      {messages.length === 0 && (
      <div className={cn("companion-quickprompts flex gap-2 overflow-x-auto pb-2 px-3 pt-3 flex-nowrap", !compact && "md:hidden")}>
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => handleQuickPrompt(p.value)}
            className={cn(
              "flex-shrink-0 px-3 py-2 rounded-full text-xs whitespace-nowrap transition-colors",
              p.primary
                ? "bg-accent text-charcoal-black border border-accent font-medium"
                : "border border-warm-white/15 text-warm-white/80 bg-warm-white/5 hover:bg-warm-white/10",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      )}

      {/* Quick prompts — desktop (unchanged) */}
      <div className={cn("hidden flex-wrap gap-2 px-5 pt-4", !compact && "md:flex")}>
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => handleQuickPrompt(p.value)}
            className={cn(
              "text-xs px-3 py-1.5 rounded-full border transition-colors",
              p.primary
                ? "bg-accent text-charcoal-black border-accent hover:bg-accent/90 font-medium"
                : "bg-warm-white/5 text-warm-white/75 border-warm-white/15 hover:bg-warm-white/10 hover:text-warm-white",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="px-5 py-5 space-y-4 max-h-[460px] min-h-[260px] overflow-y-auto"
      >
        {!hydrated ? (
          <div className="flex items-center justify-center py-10 text-warm-white/40 text-sm">
            <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Loading your conversation…
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 text-warm-white/45 text-sm max-w-md mx-auto">
            <Flame className="h-6 w-6 mx-auto mb-3 text-accent/70" />
            Your companion is ready. Tap a quick prompt above or ask anything that's on your heart.
          </div>
        ) : (
          messages.map((m) => (
            <Bubble
              key={m.id}
              message={m}
              status={ttsStatus[m.id] ?? "idle"}
              isPlaying={playingId === m.id}
              onToggleAudio={() =>
                void playMessageAudio(m.id, m.content, MANUAL_MAX_CHARS)
              }
            />
          ))
        )}
      </div>

      {/* Input */}
      <div className="border-t border-accent/15 bg-charcoal-black/60 p-3">
        <div className="flex items-end gap-2">
          <Textarea
            id="companion-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder="Ask your companion..."
            rows={1}
            className="resize-none min-h-[44px] max-h-[160px] bg-warm-white/5 border-warm-white/15 text-warm-white placeholder:text-warm-white/35 focus-visible:ring-accent/40"
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={toggleVoice}
            className={cn(
              "h-11 w-11 shrink-0 text-warm-white/70 hover:text-warm-white hover:bg-warm-white/5",
              recording && "text-accent hover:text-accent",
            )}
            aria-label="Voice input"
          >
            <Mic className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            onClick={() => void sendMessage(input)}
            disabled={sending || !input.trim()}
            className="h-11 w-11 shrink-0 bg-accent text-charcoal-black hover:bg-accent/90"
            aria-label="Send"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}

function Bubble({
  message,
  status,
  isPlaying,
  onToggleAudio,
}: {
  message: ChatMessage;
  status: TtsStatus;
  isPlaying: boolean;
  onToggleAudio: () => void;
}) {
  const isUser = message.role === "user";
  const showAudioControls =
    !isUser && !message.pending && !message.speaking && message.content.length > 0 && message.revealed;
  const tooLongForAudio = message.content.length > MANUAL_MAX_CHARS;

  // Assistant body state:
  //  - pending  → thinking dots
  //  - speaking → waveform (text hidden)
  //  - revealed → fade in text
  let assistantBody: React.ReactNode = null;
  if (!isUser) {
    if (message.pending && !message.speaking) {
      assistantBody = <TypingDots />;
    } else if (message.speaking) {
      assistantBody = <Waveform />;
    } else if (message.revealed) {
      assistantBody = (
        <div className="companion-prose companion-text-reveal">
          <ReactMarkdown
            components={{
              strong: ({ children }) => (
                <strong className="text-accent font-semibold">{children}</strong>
              ),
              blockquote: ({ children }) => (
                <blockquote className="border-l-2 border-accent/50 pl-3 my-2 italic text-warm-white/85">
                  {children}
                </blockquote>
              ),
              ul: ({ children }) => (
                <ul className="list-disc pl-5 space-y-1 my-2">{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal pl-5 space-y-1 my-2">{children}</ol>
              ),
              p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
              h1: ({ children }) => (
                <h3 className="text-accent font-semibold text-sm uppercase tracking-wider mt-3 mb-1">
                  {children}
                </h3>
              ),
              h2: ({ children }) => (
                <h3 className="text-accent font-semibold text-sm uppercase tracking-wider mt-3 mb-1">
                  {children}
                </h3>
              ),
              h3: ({ children }) => (
                <h3 className="text-accent font-semibold text-sm uppercase tracking-wider mt-3 mb-1">
                  {children}
                </h3>
              ),
              code: ({ children }) => (
                <code className="bg-warm-white/10 px-1 py-0.5 rounded text-xs">
                  {children}
                </code>
              ),
              a: ({ children, href }) => (
                <a href={href} className="text-accent underline" target="_blank" rel="noreferrer">
                  {children}
                </a>
              ),
            }}
          >
            {message.content}
          </ReactMarkdown>

          {showAudioControls && (
            <div className="mt-2 flex items-center gap-2 text-[11px] text-warm-white/45">
              <button
                type="button"
                onClick={onToggleAudio}
                disabled={status === "loading" || tooLongForAudio || status === "error"}
                className={cn(
                  "inline-flex items-center justify-center h-6 w-6 rounded-full border transition-colors",
                  isPlaying
                    ? "bg-accent text-charcoal-black border-accent"
                    : "border-warm-white/20 text-warm-white/65 hover:text-warm-white hover:border-warm-white/40",
                  (tooLongForAudio || status === "error") &&
                    "opacity-40 cursor-not-allowed",
                )}
                aria-label={isPlaying ? "Stop playback" : "Listen to this reply (1 credit)"}
                title={
                  tooLongForAudio
                    ? "Message too long for voice"
                    : isPlaying
                      ? "Stop"
                      : "Listen (1 credit)"
                }
              >
                {status === "loading" ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : isPlaying ? (
                  <Square className="h-3 w-3" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
              </button>
              {status === "loading" ? (
                <span>Speaking…</span>
              ) : isPlaying ? (
                <span className="text-accent/80">Playing</span>
              ) : status === "error" ? (
                <span>Voice unavailable</span>
              ) : tooLongForAudio ? (
                <span>Too long for voice</span>
              ) : (
                <span>Listen</span>
              )}
            </div>
          )}

          <MessageActions content={message.content} source="manual" variant="dark" />
        </div>
      );
    }
  }

  return (
    <div className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed relative",
          isUser
            ? "bg-accent text-charcoal-black rounded-br-sm"
            : "bg-warm-white/5 text-warm-white border border-warm-white/10 rounded-bl-sm",
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          assistantBody
        )}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 py-1">
      <span className="h-1.5 w-1.5 rounded-full bg-accent/70 animate-pulse [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 rounded-full bg-accent/70 animate-pulse [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 rounded-full bg-accent/70 animate-pulse" />
    </div>
  );
}

function Waveform() {
  // 5 vertical bars rippling like an equalizer while audio plays.
  const delays = ["0ms", "120ms", "240ms", "360ms", "480ms"];
  return (
    <div
      className="flex items-center justify-center gap-1 h-7 px-1"
      aria-label="Companion is speaking"
    >
      {delays.map((d, i) => (
        <span
          key={i}
          className="inline-block w-1 rounded-full bg-accent animate-wave"
          style={{ animationDelay: d, height: "4px" }}
        />
      ))}
    </div>
  );
}
