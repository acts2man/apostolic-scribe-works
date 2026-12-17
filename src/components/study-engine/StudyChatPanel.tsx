import { Fragment, useState, useRef, useEffect } from "react";
import { ArrowRight, Flame, Loader2, Mic, RotateCcw, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { ScrollArea } from "@/components/ui/scroll-area";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { MessageActions } from "@/components/chat/MessageActions";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { useAuth } from "@/contexts/AuthContext";
import "@/styles/app/engine.css";

export interface StudyChatContext {
  verse_reference?: string;
  verse_text?: string;
  book?: string;
  chapter?: number;
  study_title?: string;
  study_mode?: string;
  study_results_summary?: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  /** Where the reader was when the question was asked (verse, chapter or study). */
  place?: string;
}

export interface QuickAction {
  label: string;
  prompt: string;
}

interface StudyChatPanelProps {
  context?: StudyChatContext;
  onClose?: () => void;
  quickActions?: QuickAction[];
  /** Auto-send the prompt instead of just filling the input */
  autoSendQuickActions?: boolean;
  /** "desktop" = fixed-width sidebar (default). "mobile" = fills its parent container. */
  variant?: "desktop" | "mobile";
  /** Which conversation this is: the Reader and the Study Engine each keep their own. */
  scope?: "reader" | "study";
}

// The conversation is kept until the member presses Clear. It used to be wiped
// whenever the verse, chapter or study changed, so tapping another verse in the
// Reader erased research in progress. Now it lives in localStorage (survives
// reloads and leaving the page), one per member and per surface, and a change of
// place only adds a marker line to the thread.
const MAX_STORED = 200;     // messages kept on this device
const MAX_SENT = 24;        // most recent messages sent with each question
const storageKey = (scope: string, userId?: string) => `mos-study-chat:${scope}:${userId ?? "anon"}`;

function readStored(key: string): Message[] {
  try {
    const raw = localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string") : [];
  } catch {
    return [];
  }
}
function writeStored(key: string, list: Message[]) {
  try {
    if (list.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(list.slice(-MAX_STORED)));
  } catch { /* ignore quota */ }
}

/** The recent part of the thread for the server: bounded, and starting with a question. */
function forServer(list: Message[]) {
  let recent = list.slice(-MAX_SENT);
  while (recent.length && recent[0].role !== "user") recent = recent.slice(1);
  return recent.map(({ role, content }) => ({ role, content }));
}

export default function StudyChatPanel({ context, onClose, quickActions, autoSendQuickActions, variant = "desktop", scope = "study" }: StudyChatPanelProps) {
  const { user } = useAuth();
  const key = storageKey(scope, user?.id);
  const [messages, setMessages] = useState<Message[]>(() => readStored(key));
  // A different member (or View As) on the same device reads their own thread.
  const loadedKeyRef = useRef(key);
  useEffect(() => {
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    setMessages(readStored(key));
  }, [key]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);
  const baseInputRef = useRef<string>("");

  // Keep the thread on this device until the member clears it.
  useEffect(() => {
    if (loadedKeyRef.current === key) writeStored(key, messages);
  }, [messages, key]);

  // The place a question is asked from, shown as a marker when it changes.
  const place =
    context?.study_title ? `Study: ${context.study_title}` :
    context?.verse_reference ? context.verse_reference :
    context?.book && context?.chapter ? `${context.book} ${context.chapter}` : undefined;

  // Auto-scroll on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isSending]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    const newMessages: Message[] = [...messages, { role: "user", content: trimmed, place }];
    setMessages(newMessages);
    setInput("");
    setIsSending(true);
    try {
      const { data, error } = await invokeEdgeFunction<{ reply?: string; error?: string }>(
        "study-chat",
        { messages: forServer(newMessages), context },
        120_000,
      );
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      const reply = (data?.reply ?? "").trim();
      if (!reply) throw new Error("Empty reply");
      const answer: Message = { role: "assistant", content: reply, place };
      setMessages(prev => [...prev, answer]);
      // If the panel closed while waiting (phone sheet), the answer is still kept.
      const stored = readStored(key);
      if (stored.length && stored[stored.length - 1].role === "user" && stored[stored.length - 1].content === trimmed) {
        writeStored(key, [...stored, answer]);
      }
    } catch (e: any) {
      const msg = displayError(e, "That question could not be answered right now. Please try again.");
      toast.error(msg);
      setMessages(prev => prev.slice(0, -1));
      setInput(trimmed);
    } finally {
      setIsSending(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleSend = () => sendPrompt(input);

  const handleQuickAction = (prompt: string) => {
    if (autoSendQuickActions) {
      sendPrompt(prompt);
    } else {
      setInput(prompt);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── Voice input (Web Speech API) ────────────────────────────────
  const toggleVoiceInput = () => {
    // Stop if already listening
    if (isListening && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* noop */ }
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Voice input isn't supported in this browser");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    baseInputRef.current = input.trim() ? input.trim() + " " : "";

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join("");
      setInput(baseInputRef.current + transcript);
    };
    recognition.onerror = (e: any) => {
      if (e.error !== "aborted" && e.error !== "no-speech") {
        toast.error("Couldn't capture voice");
      }
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      requestAnimationFrame(() => inputRef.current?.focus());
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      toast.error("Couldn't start voice input");
    }
  };

  // Clean up active recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch { /* noop */ }
      }
    };
  }, []);

  const clearChat = () => {
    if (isClearing || messages.length === 0) return;
    const before = messages;
    setIsClearing(true);
    setMessages([]);
    toast("Conversation cleared", {
      action: { label: "Undo", onClick: () => setMessages(before) },
      duration: 8000,
    });
    setTimeout(() => setIsClearing(false), 600);
  };

  // What the assistant is working from, in a line under its name.
  const contextChip = (() => {
    if (context?.study_title) return `Working from your study: ${context.study_title}`;
    if (context?.verse_reference) return `Reading ${context.verse_reference} with you`;
    if (context?.book && context?.chapter) return `Reading ${context.book} ${context.chapter} with you`;
    return null;
  })();

  const quickPrompts = context?.verse_reference
    ? [
        `Explain ${context.verse_reference} in plain language`,
        `What's the governing truth here?`,
        `Show me the original Greek/Hebrew that matters`,
        `What would I preach from this?`,
      ]
    : context?.study_title
    ? [
        `What's the deepest tension in this study?`,
        `Walk me through the strongest angle to preach`,
        `What cross references should I chase?`,
        `Where does this land in the gospel?`,
      ]
    : [
        `Help me study Romans 5:1`,
        `What does grace really mean in Ephesians 2:8?`,
        `Trace holiness from Genesis to Revelation`,
        `Walk me through Romans 8:28-39`,
      ];

  const isMobileVariant = variant === "mobile";

  // The panel carries its own look (`mx` on its root), so it reads the same docked
  // beside a study, docked beside the Reader, or filling a sheet on a phone. Only
  // the layout words below differ between the two variants, and they are unchanged.
  return (
    <div
      className={
        isMobileVariant
          ? "mx mos-schat flex w-full h-full flex-col"
          : "mx mos-schat mos-schat-docked hidden lg:flex w-[340px] xl:w-[390px] shrink-0 flex-col h-full"
      }
      aria-label="Study assistant"
    >
      <div className="mos-schat-head mx-study-head">
        <span className="mx-mark"><Flame /></span>
        <div>
          <strong>Study assistant</strong>
          <small>{contextChip ?? "Ready to study"}</small>
        </div>
        <button type="button" className="mx-tbtn" onClick={clearChat} title="Clear the whole conversation" disabled={isClearing || messages.length === 0}>
          <RotateCcw className={isClearing ? "animate-spin" : undefined} />
          Clear
        </button>
        {onClose && (
          <button type="button" className="mx-x" onClick={onClose} aria-label="Close the study assistant">
            <X />
          </button>
        )}
      </div>

      {/* Quick action chips (verse-context shortcuts in Bible Reader, etc.) */}
      {quickActions && quickActions.length > 0 && (
        <div className="mos-schat-quick">
          {quickActions.map(qa => (
            <button
              key={qa.label}
              type="button"
              className="mx-chip mx-sm"
              onClick={() => handleQuickAction(qa.prompt)}
              disabled={isSending}
            >
              {qa.label}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1" ref={scrollRef as any}>
        <div className="mos-schat-body">
          {messages.length === 0 && !isSending && (() => {
            const lead = (
              <div className="mx-empty-s">
                {context?.study_title
                  ? "This whole study is in front of the assistant. Ask it to go further, or to turn it toward a message."
                  : "Ask anything about scripture. I'll walk through it with you — context, original language, and what to preach."}
              </div>
            );
            const prompts = (
              <div className="mos-schat-prompts">
                {quickPrompts.map(p => (
                  <button
                    key={p}
                    type="button"
                    className="mx-chip mx-sm"
                    onClick={() => { setInput(p); inputRef.current?.focus(); }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            );
            // Where the page already gives its own shortcuts above, these come second, under a label.
            return quickActions && quickActions.length > 0
              ? <>{lead}<p className="mx-label mos-schat-try">Try asking</p>{prompts}</>
              : <>{prompts}{lead}</>;
          })()}

          {messages.length > 0 && (
            <div className="mx-thread">
              {messages.map((m, i) => {
                // A marker where the questions move to another verse, chapter or study.
                const prevAsk = messages.slice(0, i).reverse().find(x => x.role === "user");
                const marker = m.role === "user" && m.place && (prevAsk ? prevAsk.place !== m.place : messages.some(x => x.place && x.place !== m.place))
                  ? <div key={`p${i}`} className="mos-schat-place">{m.place}</div>
                  : null;
                return m.role === "user" ? (
                  <Fragment key={i}>{marker}<div className="mx-bub mx-me">{m.content}</div></Fragment>
                ) : (
                  <div key={i} className="mos-schat-reply">
                    <div className="mx-bub">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                    <MessageActions
                      content={m.content}
                      source="study_engine"
                      sourceReference={
                        context?.verse_reference ||
                        (context?.book && context?.chapter ? `${context.book} ${context.chapter}` : undefined) ||
                        context?.study_title
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}

          {isSending && (
            <div className="mos-schat-wait">
              <Loader2 className="animate-spin" />
              <span>Thinking through scripture…</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="mos-schat-foot">
        <div className="mx-ask">
          <textarea
            ref={inputRef}
            className="mx-field"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? "Listening… speak now" : context?.study_title ? "Ask about this study…" : "Ask about this passage…"}
            rows={2}
            disabled={isSending}
            aria-label="Ask the study assistant"
          />
          <div className="mos-schat-send">
            <button
              type="button"
              className="mos-schat-mic"
              onClick={toggleVoiceInput}
              disabled={isSending}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
              aria-pressed={isListening}
              title={isListening ? "Stop listening" : "Speak your question"}
            >
              <Mic />
            </button>
            <button
              type="button"
              className="mx-btn"
              onClick={handleSend}
              disabled={isSending || !input.trim()}
              aria-label="Send"
            >
              {isSending ? <Loader2 className="animate-spin" /> : <ArrowRight />}
            </button>
          </div>
        </div>
        <p className="mos-schat-hint">
          {isListening ? "Tap mic to stop · transcribing your voice" : "Enter to send · Shift+Enter for newline · Tap mic to speak"}
        </p>
      </div>
    </div>
  );
}
