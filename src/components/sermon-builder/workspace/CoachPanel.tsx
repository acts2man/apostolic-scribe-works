import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Send, Loader2, Sparkles, RefreshCw, RotateCcw, ArrowRight, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import MicButton from "@/components/ui/MicButton";
import ReactMarkdown from "react-markdown";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import type { DraftSection } from "./DraftCanvas";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  sermon: GeneratedSermon | null;
  sermonId?: string | null;
  onRegenerateSection?: (section: string, corrections: string[]) => Promise<void>;
  onRegenerateSermon?: (corrections: string[]) => Promise<void>;
  isRegenerating?: boolean;
  onSendToSection?: (sectionId: string, content: string) => void;
  draftSections: DraftSection[];
  /** Called when user starts the initial build from conversation */
  onInitialBuild?: (prompt: string) => void;
  isGenerating?: boolean;
  /** Called to convert conversation into structured draft sections */
  onConvertToDraft?: (sections: Partial<Record<string, string>>) => void;
}

const SECTION_TARGETS = [
  { id: "scripture", label: "Scripture", icon: "📖" },
  { id: "context", label: "Context", icon: "🌍" },
  { id: "tension", label: "Tension", icon: "⚡" },
  { id: "revelation", label: "Revelation", icon: "💡" },
  { id: "application", label: "Application", icon: "💬" },
  { id: "propheticBuild", label: "Prophetic Build", icon: "🔥" },
  { id: "altarCall", label: "Altar Call", icon: "🙏" },
  { id: "apostolicInsight", label: "Apostolic", icon: "✝" },
  { id: "extraNotes", label: "Notes", icon: "📝" },
];

const STARTER_PROMPTS = [
  "I have a burden about…",
  "Build a message around this scripture…",
  "Help me shape a teaching on…",
  "I want to address this issue in my congregation…",
  "Start with the tension in this text…",
  "Create an opening that pulls them in immediately…",
];

const REFINE_PROMPTS = [
  "Make the opening more direct",
  "Stay in the tension longer",
  "The revelation needs to hit harder",
  "Remove the anchor statement",
  "This doesn't sound like how I preach",
  "Build a stronger prophetic close",
  "Convert this conversation into message notes",
  "Make this outline looser",
];

export default function CoachPanel({
  sermon, sermonId, onRegenerateSection, onRegenerateSermon,
  isRegenerating, onSendToSection, draftSections, onInitialBuild, isGenerating,
  onConvertToDraft,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sendToTarget, setSendToTarget] = useState<string | null>(null);
  const [selectedMsgIdx, setSelectedMsgIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasSermon = !!sermon?.scriptureText;
  const prompts = hasSermon ? REFINE_PROMPTS : STARTER_PROMPTS;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isRegenerating]);

  const corrections = useMemo(() =>
    messages.filter(m => m.role === "user").map(m => m.content),
    [messages]
  );

  const sendMessage = useCallback(async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isStreaming) return;

    // If no sermon yet, this is the initial build prompt
    if (!hasSermon && onInitialBuild && messages.length === 0) {
      onInitialBuild(msgText);
      const userMsg: Message = { role: "user", content: msgText };
      setMessages([userMsg]);
      setInput("");
      return;
    }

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

      // Ingest correction
      if (msgText.length > 20) {
        supabase.functions.invoke("voice-coach", {
          body: {
            action: "ingest_correction",
            sermon_id: sermonId,
            correction_text: msgText,
            correction_type: "conversational",
          },
        }).catch(() => {});
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to get response");
      if (!assistantContent) {
        setMessages(prev => prev.slice(0, -1));
      }
    } finally {
      setIsStreaming(false);
    }
  }, [input, messages, sermon, sermonId, isStreaming, hasSermon, onInitialBuild]);

  const handleSendToSection = useCallback((sectionId: string) => {
    if (selectedMsgIdx === null || !onSendToSection) return;
    const msg = messages[selectedMsgIdx];
    if (!msg || msg.role !== "assistant") return;
    onSendToSection(sectionId, msg.content);
    setSendToTarget(null);
    setSelectedMsgIdx(null);
    toast.success(`Content sent to draft`);
  }, [selectedMsgIdx, messages, onSendToSection]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Detect if user asks to convert conversation to notes
  const handleConvertToDraft = useCallback(() => {
    if (!onConvertToDraft || messages.length < 2) return;
    // Gather all assistant content
    const assistantMessages = messages.filter(m => m.role === "assistant").map(m => m.content);
    const combined = assistantMessages.join("\n\n");
    // Send to the extra notes section as a starting point
    onConvertToDraft({ extraNotes: combined });
    toast.success("Conversation content added to draft notes");
  }, [messages, onConvertToDraft]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border/20 bg-card/40">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-accent/15 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-accent" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">Voice Coach</p>
            <p className="text-[11px] text-muted-foreground">
              {hasSermon ? "Refine, challenge, and reshape your message" : "Describe your burden — let's build together"}
            </p>
          </div>
          {messages.length >= 2 && onConvertToDraft && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleConvertToDraft}
              className="text-[11px] gap-1.5 border-accent/25 text-accent hover:bg-accent/10"
            >
              <Wand2 className="h-3 w-3" /> To Notes
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.length === 0 && !isGenerating ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-5 py-8">
            <div className="h-14 w-14 rounded-full bg-accent/10 flex items-center justify-center">
              <Sparkles className="h-6 w-6 text-accent/60" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-foreground">
                {hasSermon ? "Refine This Message" : "What's On Your Heart?"}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs">
                {hasSermon
                  ? "Challenge the structure, adjust the tone, reshape any section, or say 'convert to notes' to push content into your draft."
                  : "Share a burden, scripture, topic, or story. The system will begin building from your voice."}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-sm">
              {prompts.map((prompt, i) => (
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
          <>
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[90%] rounded-2xl px-4 py-3 ${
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

                  {/* Send to Draft button on assistant messages */}
                  {msg.role === "assistant" && onSendToSection && (
                    <div className="mt-2 pt-2 border-t border-border/20">
                      {selectedMsgIdx === i && sendToTarget === "choosing" ? (
                        <div className="flex flex-wrap gap-1">
                          {SECTION_TARGETS.map(t => (
                            <button
                              key={t.id}
                              onClick={() => handleSendToSection(t.id)}
                              className="text-[10px] px-2 py-1 rounded-full bg-accent/10 text-accent hover:bg-accent/20 transition-colors"
                            >
                              {t.icon} {t.label}
                            </button>
                          ))}
                          <button
                            onClick={() => { setSendToTarget(null); setSelectedMsgIdx(null); }}
                            className="text-[10px] px-2 py-1 text-muted-foreground hover:text-foreground"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setSelectedMsgIdx(i); setSendToTarget("choosing"); }}
                          className="text-[10px] text-muted-foreground hover:text-accent transition-colors flex items-center gap-1"
                        >
                          <ArrowRight className="h-3 w-3" /> Send to Draft
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Streaming indicator */}
            {isStreaming && messages[messages.length - 1]?.role !== "assistant" && (
              <div className="flex justify-start">
                <div className="bg-muted/30 rounded-2xl px-4 py-3">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                </div>
              </div>
            )}

            {/* Generating indicator */}
            {isGenerating && (
              <div className="flex justify-start">
                <div className="bg-accent/5 border border-accent/20 rounded-2xl px-4 py-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <span className="text-sm text-foreground">Building your message…</span>
                </div>
              </div>
            )}

            {/* Regenerating indicator */}
            {isRegenerating && (
              <div className="flex justify-start">
                <div className="bg-accent/5 border border-accent/20 rounded-2xl px-4 py-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <span className="text-sm text-foreground">Rebuilding with your coaching…</span>
                </div>
              </div>
            )}

            {/* Rebuild actions */}
            {hasSermon && corrections.length > 0 && !isStreaming && !isRegenerating && (
              <div className="rounded-xl bg-accent/5 border border-accent/15 p-3 space-y-2">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Apply Coaching</p>
                <div className="flex flex-wrap gap-1.5">
                  {onRegenerateSermon && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onRegenerateSermon(corrections)}
                      disabled={isRegenerating}
                      className="text-[11px] gap-1.5 bg-accent/10 border-accent/25 text-accent hover:bg-accent/20"
                    >
                      <RefreshCw className="h-3 w-3" /> Rebuild Full Message
                    </Button>
                  )}
                  {onRegenerateSection && (
                    <>
                      {draftSections.filter(s => s.visible && s.content).map(sec => (
                        <Button
                          key={sec.id}
                          size="sm"
                          variant="outline"
                          onClick={() => onRegenerateSection(sec.id, corrections)}
                          disabled={isRegenerating}
                          className="text-[11px] gap-1 border-border/30 text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                        >
                          <RotateCcw className="h-3 w-3" /> {sec.label}
                        </Button>
                      ))}
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-border/20 bg-card/40">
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
            placeholder={hasSermon ? "Challenge, refine, or reshape…" : "Share what's on your heart…"}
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
  );
}
