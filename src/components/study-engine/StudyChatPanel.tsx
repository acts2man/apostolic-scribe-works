import { useState, useRef, useEffect } from "react";
import { Send, Loader2, MessageSquareText, X, Sparkles, RotateCcw, Mic } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { MessageActions } from "@/components/chat/MessageActions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { displayError } from "@/lib/edgeFunctionError";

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
}

const STORAGE_KEY = "study-chat-history";

export default function StudyChatPanel({ context, onClose, quickActions, autoSendQuickActions, variant = "desktop" }: StudyChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);
  const baseInputRef = useRef<string>("");

  // Persist history across tab switches in same session
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch { /* ignore quota */ }
  }, [messages]);

  // Clear history whenever the active study context changes (new study,
  // different verse, or context cleared entirely). This prevents the
  // assistant from carrying answers about a previous passage into a new one.
  const contextKey = `${context?.study_title ?? ""}|${context?.study_mode ?? ""}|${context?.verse_reference ?? ""}`;
  const lastContextKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (lastContextKeyRef.current === null) {
      lastContextKeyRef.current = contextKey;
      return;
    }
    if (lastContextKeyRef.current !== contextKey) {
      lastContextKeyRef.current = contextKey;
      setMessages([]);
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, [contextKey]);

  // Auto-scroll on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isSending]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    const newMessages: Message[] = [...messages, { role: "user", content: trimmed }];
    setMessages(newMessages);
    setInput("");
    setIsSending(true);
    try {
      const { data, error } = await invokeEdgeFunction<{ reply?: string; error?: string }>(
        "study-chat",
        { messages: newMessages, context },
        120_000,
      );
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      const reply = (data?.reply ?? "").trim();
      if (!reply) throw new Error("Empty reply");
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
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
    if (isClearing) return;
    setIsClearing(true);
    setMessages([]);
    sessionStorage.removeItem(STORAGE_KEY);
    setTimeout(() => setIsClearing(false), 600);
  };

  const contextChip = (() => {
    if (context?.study_title) return `Studying: ${context.study_title}`;
    if (context?.verse_reference) return `On: ${context.verse_reference}`;
    if (context?.book && context?.chapter) return `Reading: ${context.book} ${context.chapter}`;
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

  return (
    <div
      className={
        isMobileVariant
          ? "mos-chat-panel flex w-full h-full bg-card flex-col"
          : "mos-chat-panel hidden lg:flex w-[340px] xl:w-[390px] shrink-0 border-l border-border bg-card flex-col h-full"
      }
    >
      {/* Header — dark bg matching Message Assistant */}
      <div className="flex items-center justify-between px-5 py-4 bg-primary text-primary-foreground shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-accent/20 flex items-center justify-center shrink-0">
            <MessageSquareText className="h-5 w-5 text-accent" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold tracking-tight">Study Chat</h3>
            <p className="text-[11px] text-primary-foreground/60 truncate">
              {contextChip ?? "Ready to study"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={clearChat}
            title="Clear conversation"
            disabled={isClearing}
            className="h-8 gap-1.5 px-2.5 text-[11px] text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${isClearing ? "animate-spin" : ""}`} />
            Clear
          </Button>
          {onClose && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>


      {/* Quick action pills (verse-context shortcuts in Bible Reader, etc.) */}
      {quickActions && quickActions.length > 0 && (
        <div className="px-4 py-2.5 border-b border-border/60 shrink-0 bg-muted/20">
          <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap">
            {quickActions.map(qa => (
              <button
                key={qa.label}
                onClick={() => handleQuickAction(qa.prompt)}
                disabled={isSending}
                className="flex-shrink-0 text-[11px] font-medium px-3 py-1.5 rounded-full bg-background hover:bg-accent hover:text-accent-foreground border border-border/60 text-foreground/80 transition-colors disabled:opacity-50"
              >
                {qa.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1" ref={scrollRef as any}>
        <div className="px-5 py-5 space-y-5">
          {messages.length === 0 && !isSending && (
            <div className="space-y-5">
              <div className="text-center space-y-2 pt-4">
                <div className="h-12 w-12 rounded-2xl bg-accent/10 mx-auto flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-accent" />
                </div>
                <p className="text-sm font-medium text-foreground">Study with me</p>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-[260px] mx-auto">
                  Ask anything about scripture. I'll walk through it with you — context, original language, and what to preach.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-medium px-1">
                  Try asking
                </p>
                {quickPrompts.map(p => (
                  <button
                    key={p}
                    onClick={() => { setInput(p); inputRef.current?.focus(); }}
                    className="w-full text-left text-xs text-foreground/80 hover:text-foreground bg-muted/40 hover:bg-muted/70 px-3 py-2.5 rounded-xl transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              {m.role === "user" ? (
                <div className="max-w-[85%] bg-accent/10 text-foreground text-sm rounded-2xl rounded-tr-md px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                  {m.content}
                </div>
              ) : (
                <div className="max-w-full">
                  <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-foreground/90 leading-relaxed
                    prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5
                    prose-headings:font-semibold prose-headings:text-foreground prose-headings:mt-3 prose-headings:mb-1.5
                    prose-strong:text-foreground prose-strong:font-semibold
                    prose-code:text-accent prose-code:bg-muted/60 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:before:content-[''] prose-code:after:content-['']
                    prose-blockquote:border-l-accent prose-blockquote:text-foreground/75">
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
              )}
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Thinking through scripture…</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t border-border/60 p-3 shrink-0 bg-card">
        <div className="relative">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isListening ? "Listening… speak now" : "Ask about this passage…"}
            rows={2}
            disabled={isSending}
            className="w-full resize-none rounded-xl border border-border/60 bg-background text-sm px-3.5 py-2.5 pr-[88px] focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 placeholder:text-muted-foreground/40 disabled:opacity-60"
          />

          {/* Mic + Send cluster */}
          <div className="absolute right-2 bottom-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={isSending}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
              title={isListening ? "Stop listening" : "Speak your question"}
              className={cn(
                "h-8 w-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-30",
                isListening
                  ? "bg-destructive text-destructive-foreground animate-pulse"
                  : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              )}
            >
              <Mic className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleSend}
              disabled={isSending || !input.trim()}
              className="h-8 w-8 rounded-lg bg-accent text-accent-foreground flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-accent/90 transition-colors"
            >
              {isSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground/50 mt-1.5 px-1">
          {isListening ? "Tap mic to stop · transcribing your voice" : "Enter to send · Shift+Enter for newline · Tap mic to speak"}
        </p>
      </div>
    </div>
  );
}
