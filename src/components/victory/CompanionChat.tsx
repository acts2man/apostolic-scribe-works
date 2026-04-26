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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Visible (typewriter-revealed) portion of the content. */
  displayContent?: string;
  /** True while waiting for TTS / response — shows thinking dots. */
  pending?: boolean;
  /** True while typewriter is actively revealing characters. */
  typing?: boolean;
}

type TtsStatus = "idle" | "loading" | "ready" | "error";

const QUICK_PROMPTS: { label: string; value: string; primary?: boolean }[] = [
  { label: "Teach me something", value: "Teach me something I need today", primary: true },
  { label: "I'm struggling with…", value: "I'm struggling with " },
  { label: "Give me a scripture for…", value: "Give me a scripture for " },
  { label: "Help me understand…", value: "Help me understand " },
];

const MUTE_STORAGE_KEY = "companion-chat-muted";
const AUTOPLAY_MAX_CHARS = 1500;
const MANUAL_MAX_CHARS = 3000;
const TTS_TIMEOUT_MS = 3000;
const FALLBACK_MS_PER_CHAR = 20;

export default function CompanionChat() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [recording, setRecording] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  });
  const [ttsStatus, setTtsStatus] = useState<Record<string, TtsStatus>>({});
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Persist mute preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? "1" : "0");
  }, [muted]);

  // Hydrate last 10 turns from victory_entries — already-known messages reveal
  // immediately (no typewriter on history).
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
            displayContent: row.content,
          });
        }
        if (row.ai_response) {
          hydratedMessages.push({
            id: `${row.id}-a`,
            role: "assistant",
            content: row.ai_response,
            displayContent: row.ai_response,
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

  // Stop any audio + typewriter on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      stopTypewriter();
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
  }

  function stopTypewriter() {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }

  /**
   * Reveal `text` into the message identified by `messageId` over `durationMs`
   * milliseconds. Marks the message as `typing` while running, clears the flag
   * when complete.
   */
  function startTypewriter(messageId: string, text: string, durationMs: number) {
    stopTypewriter();
    if (!text) {
      finishTypewriter(messageId, text);
      return;
    }
    const total = text.length;
    const safeDuration = Math.max(durationMs, total * 4); // floor at ~4ms/char
    // Tick about every 30ms — smooth without hammering React.
    const tickMs = 30;
    const charsPerTick = Math.max(1, Math.ceil((total / safeDuration) * tickMs));
    let revealed = 0;

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, displayContent: "", typing: true, pending: false }
          : m,
      ),
    );

    typingTimerRef.current = window.setInterval(() => {
      revealed = Math.min(total, revealed + charsPerTick);
      const slice = text.slice(0, revealed);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, displayContent: slice } : m,
        ),
      );
      if (revealed >= total) {
        stopTypewriter();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? { ...m, displayContent: text, typing: false }
              : m,
          ),
        );
      }
    }, tickMs);
  }

  function finishTypewriter(messageId: string, text: string) {
    stopTypewriter();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, displayContent: text, typing: false, pending: false }
          : m,
      ),
    );
  }

  async function fetchTtsAudio(messageId: string, text: string): Promise<string | null> {
    if (audioCacheRef.current[messageId]) return audioCacheRef.current[messageId];
    setTtsStatus((s) => ({ ...s, [messageId]: "loading" }));
    try {
      const { data, error } = await supabase.functions.invoke("tts", {
        body: { text },
      });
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

  /**
   * Manual replay (speaker icon click). Re-uses the typewriter sync if the
   * message hasn't fully revealed yet; otherwise just plays the cached audio.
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
    audio.onended = () => {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
        setPlayingId((curr) => (curr === messageId ? null : curr));
      }
    };
    audio.onerror = () => {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
        setPlayingId((curr) => (curr === messageId ? null : curr));
      }
    };
    try {
      await audio.play();
    } catch {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
      }
      setPlayingId((curr) => (curr === messageId ? null : curr));
    }
  }

  /**
   * Synchronized reveal: when a fresh response arrives, hold the text hidden,
   * fetch TTS, then start audio + typewriter together so they finish at
   * roughly the same moment.
   */
  async function revealWithVoiceSync(messageId: string, text: string) {
    // Muted → fast typewriter, no audio
    if (muted) {
      startTypewriter(messageId, text, text.length * FALLBACK_MS_PER_CHAR);
      return;
    }

    // Race TTS fetch against a 3s timeout
    const ttsPromise = fetchTtsAudio(messageId, text);
    const timeoutPromise = new Promise<null>((resolve) =>
      window.setTimeout(() => resolve(null), TTS_TIMEOUT_MS),
    );
    const src = await Promise.race([ttsPromise, timeoutPromise]);

    if (!src) {
      // Fallback: fast typewriter, no audio (TTS may still resolve later but
      // we ignore it for sync purposes — speaker icon stays usable for replay).
      startTypewriter(messageId, text, text.length * FALLBACK_MS_PER_CHAR);
      return;
    }

    stopAudio();
    const audio = new Audio(src);
    audio.preload = "auto";
    currentAudioRef.current = audio;

    let started = false;

    const beginSync = async (durationSeconds: number) => {
      if (started) return;
      started = true;
      if (currentAudioRef.current !== audio) return; // superseded

      const durationMs = Math.max(
        text.length * 4,
        Math.round(durationSeconds * 1000),
      );

      // Try to start audio FIRST, then kick off typewriter on the very next
      // tick so both begin together. If autoplay is blocked, fall through to
      // typewriter-only.
      try {
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === "function") {
          await playPromise;
        }
        setPlayingId(messageId);
        startTypewriter(messageId, text, durationMs);
      } catch {
        if (currentAudioRef.current === audio) currentAudioRef.current = null;
        setPlayingId((curr) => (curr === messageId ? null : curr));
        startTypewriter(messageId, text, text.length * FALLBACK_MS_PER_CHAR);
      }
    };

    const handleReady = () => {
      const d = Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : (text.length * FALLBACK_MS_PER_CHAR) / 1000;
      void beginSync(d);
    };

    // Prefer canplaythrough so playback starts smoothly with no buffering gap.
    audio.addEventListener("canplaythrough", handleReady, { once: true });
    audio.addEventListener("loadeddata", handleReady, { once: true });
    audio.addEventListener("loadedmetadata", handleReady, { once: true });

    audio.onended = () => {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
        setPlayingId((curr) => (curr === messageId ? null : curr));
      }
      // Make sure text is fully revealed even if audio finished slightly first.
      finishTypewriter(messageId, text);
    };

    audio.onerror = () => {
      if (currentAudioRef.current === audio) {
        currentAudioRef.current = null;
        setPlayingId((curr) => (curr === messageId ? null : curr));
      }
      if (!started) {
        started = true;
        startTypewriter(messageId, text, text.length * FALLBACK_MS_PER_CHAR);
      } else {
        finishTypewriter(messageId, text);
      }
    };

    // Kick the loader (data: URLs are usually instant, but be explicit).
    try {
      audio.load();
    } catch {
      // ignore
    }

    // Safety net: if no ready event fires within 3s, start anyway with estimate.
    window.setTimeout(() => {
      if (!started) {
        void beginSync((text.length * FALLBACK_MS_PER_CHAR) / 1000);
      }
    }, TTS_TIMEOUT_MS);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setInput("");
    setSending(true);

    const userMsg: ChatMessage = {
      id: `local-${Date.now()}-u`,
      role: "user",
      content: trimmed,
      displayContent: trimmed,
    };
    const pendingId = `local-${Date.now()}-a`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: pendingId,
        role: "assistant",
        content: "",
        displayContent: "",
        pending: true,
      },
    ]);

    try {
      const { data, error } = await supabase.functions.invoke("victory-teach", {
        body: {
          mode: "chat",
          message: trimmed,
          history: historyForApi,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const markdown =
        typeof data?.markdown === "string" && data.markdown.trim()
          ? data.markdown
          : "I'm here. Could you say a little more about what's on your heart?";

      // Store full content but keep displayContent empty + pending=true while
      // we wait for TTS to be ready. The thinking dots stay visible.
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingId
            ? { ...m, content: markdown, displayContent: "", pending: true }
            : m,
        ),
      );

      if (data?.mode === "teaching") {
        qc.invalidateQueries({ queryKey: ["victory-teachings"] });
      }

      // Decide reveal strategy
      if (markdown.length > AUTOPLAY_MAX_CHARS) {
        // Long response: skip TTS auto-play, just reveal with fast typewriter.
        startTypewriter(
          pendingId,
          markdown,
          markdown.length * FALLBACK_MS_PER_CHAR,
        );
        if (markdown.length <= MANUAL_MAX_CHARS) {
          setTtsStatus((s) => ({ ...s, [pendingId]: s[pendingId] ?? "idle" }));
        }
      } else {
        void revealWithVoiceSync(pendingId, markdown);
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
                displayContent: fallback,
                pending: false,
                typing: false,
              }
            : m,
        ),
      );
      toast.error(e?.message || "Could not reach your companion");
    } finally {
      setSending(false);
    }
  }

  function handleQuickPrompt(value: string) {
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
    stopTypewriter();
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
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-accent/15">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent shrink-0">
            <Flame className="h-5 w-5" />
            {playingId && (
              <span className="absolute -bottom-1 -right-1 flex items-end gap-0.5 bg-charcoal-black/80 rounded-md px-1 py-0.5">
                <SpeakingBar delay="0ms" />
                <SpeakingBar delay="120ms" />
                <SpeakingBar delay="240ms" />
              </span>
            )}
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
            aria-label={muted ? "Unmute companion voice" : "Mute companion voice"}
            title={muted ? "Voice muted" : "Voice on"}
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

      {/* Quick prompts */}
      <div className="flex flex-wrap gap-2 px-5 pt-4">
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
  const visible = message.displayContent ?? message.content;
  const showAudioControls =
    !isUser && !message.pending && message.content.length > 0 && !message.typing;
  const tooLongForAudio = message.content.length > MANUAL_MAX_CHARS;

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
        {message.pending ? (
          <TypingDots />
        ) : isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="companion-prose">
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
              {visible}
            </ReactMarkdown>
            {message.typing && <BlinkCursor />}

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
                  aria-label={isPlaying ? "Stop playback" : "Play message"}
                  title={
                    tooLongForAudio
                      ? "Message too long for voice"
                      : isPlaying
                        ? "Stop"
                        : "Play"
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
                ) : null}
              </div>
            )}
          </div>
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

function BlinkCursor() {
  return (
    <span
      aria-hidden="true"
      className="inline-block w-[2px] h-[1em] -mb-[2px] ml-[1px] bg-accent/80 align-baseline animate-pulse"
    />
  );
}

function SpeakingBar({ delay }: { delay: string }) {
  return (
    <span
      className="inline-block w-0.5 bg-accent rounded-sm animate-[speaking_0.9s_ease-in-out_infinite]"
      style={{ animationDelay: delay, height: "8px" }}
    />
  );
}
