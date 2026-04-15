import { useState, useRef, useCallback, useEffect } from "react";
import { Send, Loader2, Mic, MessageCircle, Sparkles, ChevronDown, RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import MicButton from "@/components/ui/MicButton";
import ReactMarkdown from "react-markdown";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  sermon: GeneratedSermon;
  sermonId?: string | null;
  className?: string;
  onRegenerateSection?: (section: string, corrections: string[]) => Promise<void>;
  onRegenerateSermon?: (corrections: string[]) => Promise<void>;
  isRegenerating?: boolean;
}

const SECTION_CHIPS = [
  { id: "opening", label: "Opening", icon: "🤝" },
  { id: "context", label: "Context", icon: "🌍" },
  { id: "tension", label: "Tension", icon: "⚡" },
  { id: "revelation", label: "Revelation", icon: "💡" },
  { id: "application", label: "Application", icon: "💬" },
  { id: "build", label: "Prophetic Build", icon: "🔥" },
  { id: "altar", label: "Altar Call", icon: "🙏" },
];

const STARTER_PROMPTS = [
  "Why did you start the message this way?",
  "This opening feels too soft — explain your reasoning.",
  "The tone feels too polished. What were you trying to preserve?",
  "You moved through the tension too quickly.",
  "Where was the system uncertain in this build?",
  "This doesn't sound like how I would expose this issue.",
];

export default function LiveVoiceCoach({ sermon, sermonId, className, onRegenerateSection, onRegenerateSermon, isRegenerating }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sectionFocus, setSectionFocus] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const userMessageCount = messages.filter(m => m.role === "user").length;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = useCallback(async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isStreaming) return;

    const userMsg: Message = { role: "user", content: msgText };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsStreaming(true);

    let assistantContent = "";

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;

      const resp = await fetch(`${supabaseUrl}/functions/v1/voice-coach`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token || supabaseKey}`,
          apikey: supabaseKey,
        },
        body: JSON.stringify({
          action: "chat",
          sermon,
          sermon_id: sermonId,
          section_focus: sectionFocus,
          messages: updatedMessages,
        }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to connect");
      }

      if (!resp.body) throw new Error("No response stream");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      const upsertAssistant = (chunk: string) => {
        assistantContent += chunk;
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m);
          }
          return [...prev, { role: "assistant", content: assistantContent }];
        });
      };

      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Try to ingest any correction signals from the user message
      if (msgText.length > 20) {
        supabase.functions.invoke("voice-coach", {
          body: {
            action: "ingest_correction",
            sermon_id: sermonId,
            correction_text: msgText,
            correction_type: "conversational",
            target_section: sectionFocus,
          },
        }).catch(() => {});
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to get response");
      // Remove the user message if we failed
      if (!assistantContent) {
        setMessages(prev => prev.slice(0, -1));
      }
    } finally {
      setIsStreaming(false);
    }
  }, [input, messages, sermon, sermonId, sectionFocus, isStreaming]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className={`rounded-2xl bg-card/60 border border-accent/15 overflow-hidden ${className || ""}`}>
      {/* Header */}
      <button
        onClick={() => setExpanded(prev => !prev)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/20 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-accent/15 flex items-center justify-center">
            <MessageCircle className="h-4 w-4 text-accent" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Live Voice Coach</p>
            <p className="text-xs text-muted-foreground">Talk to the system about this sermon — ask why, challenge, refine</p>
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {expanded && (
        <div className="border-t border-border/30">
          {/* Section focus chips */}
          <div className="px-4 py-3 border-b border-border/20 bg-muted/5">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider shrink-0">Focus:</span>
              <button
                onClick={() => setSectionFocus(null)}
                className={`text-[11px] px-2.5 py-1 rounded-full transition-colors shrink-0 ${!sectionFocus ? "bg-accent text-accent-foreground" : "bg-muted/30 text-muted-foreground hover:bg-muted/50"}`}
              >
                Whole Sermon
              </button>
              {SECTION_CHIPS.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSectionFocus(s.id === sectionFocus ? null : s.id)}
                  className={`text-[11px] px-2.5 py-1 rounded-full transition-colors shrink-0 ${sectionFocus === s.id ? "bg-accent text-accent-foreground" : "bg-muted/30 text-muted-foreground hover:bg-muted/50"}`}
                >
                  {s.icon} {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages area */}
          <div ref={scrollRef} className="h-[340px] overflow-y-auto px-5 py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">Voice Refinement Coach</p>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Ask why the sermon was built this way, challenge specific sections, explain what feels off, or refine the voice alignment.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 justify-center max-w-md">
                  {STARTER_PROMPTS.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(prompt)}
                      className="text-[11px] px-3 py-1.5 rounded-full bg-muted/30 text-muted-foreground hover:bg-accent/10 hover:text-accent transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted/30 text-foreground"
                  }`}>
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    )}
                  </div>
                </div>
              ))
            )}
            {isStreaming && messages[messages.length - 1]?.role !== "assistant" && (
              <div className="flex justify-start">
                <div className="bg-muted/30 rounded-2xl px-4 py-3">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                </div>
              </div>
            )}

            {/* Regeneration action buttons — appear after 2+ user messages */}
            {userMessageCount >= 2 && !isStreaming && (
              <div className="mt-2 p-3 rounded-xl bg-accent/5 border border-accent/15 space-y-2">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium">
                  Ready to apply these refinements?
                </p>
                <div className="flex flex-wrap gap-2">
                  {sectionFocus && onRegenerateSection && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isRegenerating}
                      onClick={() => {
                        const corrections = messages.filter(m => m.role === "user").map(m => m.content);
                        onRegenerateSection(sectionFocus, corrections);
                      }}
                      className="text-xs gap-1.5 border-accent/30 hover:bg-accent/10"
                    >
                      {isRegenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                      Revise {SECTION_CHIPS.find(s => s.id === sectionFocus)?.label || sectionFocus}
                    </Button>
                  )}
                  {onRegenerateSermon && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isRegenerating}
                      onClick={() => {
                        const corrections = messages.filter(m => m.role === "user").map(m => m.content);
                        onRegenerateSermon(corrections);
                      }}
                      className="text-xs gap-1.5 border-accent/30 hover:bg-accent/10"
                    >
                      {isRegenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                      Regenerate Full Message
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Input area */}
          <div className="px-4 py-3 border-t border-border/30 bg-muted/5">
            <div className="flex items-end gap-2">
              <MicButton
                onTranscript={(text) => setInput(prev => prev ? prev + " " + text : text)}
                className="shrink-0 self-end mb-0.5"
              />
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={sectionFocus ? `Ask about the ${sectionFocus} section...` : "Why did you build it this way? What feels off?"}
                className="min-h-[44px] max-h-[120px] text-sm resize-none rounded-xl"
                rows={1}
              />
              <Button
                size="icon"
                onClick={() => sendMessage()}
                disabled={!input.trim() || isStreaming}
                className="shrink-0 h-10 w-10 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90"
              >
                {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
