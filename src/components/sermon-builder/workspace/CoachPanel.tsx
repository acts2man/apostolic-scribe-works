import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Send, Loader2, Sparkles, RefreshCw, RotateCcw, ArrowRight, Wand2, MessageSquare, BookOpen, Flame, Zap, Heart, Mic, FileText, ChevronUp, ChevronDown, Check, Replace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import MicButton from "@/components/ui/MicButton";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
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
  onInitialBuild?: (prompt: string) => void;
  isGenerating?: boolean;
  onConvertToDraft?: (sections: Partial<Record<string, string>>) => void;
  onRequestSectionRefine?: (sectionId: string, instruction: string) => void;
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
  { label: "I have a burden about…", icon: Heart },
  { label: "Build from this scripture…", icon: BookOpen },
  { label: "Shape a teaching on…", icon: MessageSquare },
  { label: "Start in the tension…", icon: Zap },
];

const QUICK_ACTIONS = [
  { label: "Build Opening", prompt: "Build a compelling opening that pulls the listener in immediately" },
  { label: "Deepen Tension", prompt: "Stay in the tension longer — don't resolve it too quickly" },
  { label: "Sharpen Revelation", prompt: "Make the revelation hit harder and more clearly" },
  { label: "Rework Structure", prompt: "Rework the structure — make it cleaner and more natural" },
  { label: "More Like Me", prompt: "This doesn't sound like how I preach — make it sound more like my voice" },
  { label: "Press Harder", prompt: "Press harder on this point — don't back off" },
  { label: "Rebuild Message", prompt: "Rebuild this entire message with all my coaching applied" },
  { label: "To Notes", prompt: "Convert this conversation into structured message notes" },
];

export default function CoachPanel({
  sermon, sermonId, onRegenerateSection, onRegenerateSermon,
  isRegenerating, onSendToSection, draftSections, onInitialBuild, isGenerating,
  onConvertToDraft, onRequestSectionRefine,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sendToTarget, setSendToTarget] = useState<string | null>(null);
  const [selectedMsgIdx, setSelectedMsgIdx] = useState<number | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [flashSection, setFlashSection] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasSermon = !!sermon?.scriptureText;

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

    const lowerMsg = msgText.toLowerCase();
    if (onConvertToDraft && messages.length >= 2 && (
      lowerMsg.includes("convert") && lowerMsg.includes("notes") ||
      lowerMsg.includes("to notes") ||
      lowerMsg.includes("organize this into") ||
      lowerMsg.includes("build outline from")
    )) {
      handleConvertToDraft();
      return;
    }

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
  }, [input, messages, sermon, sermonId, isStreaming, hasSermon, onInitialBuild, onConvertToDraft]);

  /** Extract only the final sermon-ready content from an assistant message, stripping coaching meta-text */
  const extractSermonContent = useCallback((raw: string): string => {
    const lines = raw.split("\n");
    // Filter out lines that are clearly coaching/meta, not sermon content
    const coachingPatterns = [
      /^(would you like|let me know|here'?s what i|i'?ve |i can |shall i|do you want|feel free|let's)/i,
      /^(this section|this version|i'?m |note:|tip:|coaching:|explanation:)/i,
      /^(okay|sure|great|alright|absolutely)[,.]?\s/i,
    ];
    const filtered = lines.filter(line => {
      const trimmed = line.trim();
      if (!trimmed) return true; // keep blank lines for spacing
      return !coachingPatterns.some(p => p.test(trimmed));
    });
    // Trim trailing blank lines
    let result = filtered.join("\n").trim();
    // If filtering removed everything, fall back to original
    if (result.length < 20 && raw.trim().length > 20) result = raw.trim();
    return result;
  }, []);

  const handleSendToSection = useCallback((sectionId: string) => {
    if (selectedMsgIdx === null || !onSendToSection) return;
    const msg = messages[selectedMsgIdx];
    if (!msg || msg.role !== "assistant") return;

    const cleanContent = extractSermonContent(msg.content);
    onSendToSection(sectionId, cleanContent);
    setSendToTarget(null);
    setSelectedMsgIdx(null);

    setFlashSection(sectionId);
    setTimeout(() => setFlashSection(null), 2000);

    const label = SECTION_TARGETS.find(t => t.id === sectionId)?.label || "draft";
    toast.success(`${label} updated`, { description: "Section replaced in draft" });
  }, [selectedMsgIdx, messages, onSendToSection, extractSermonContent]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleConvertToDraft = useCallback(() => {
    if (!onConvertToDraft || messages.length < 2) return;
    const assistantMessages = messages.filter(m => m.role === "assistant").map(m => extractSermonContent(m.content));
    const combined = assistantMessages.join("\n\n");
    onConvertToDraft({ extraNotes: combined });
    setFlashSection("extraNotes");
    setTimeout(() => setFlashSection(null), 2000);
    toast.success("Conversation organized into your draft notes");
  }, [messages, onConvertToDraft, extractSermonContent]);

  const handleQuickAction = (action: typeof QUICK_ACTIONS[0]) => {
    if (action.label === "To Notes") {
      handleConvertToDraft();
    } else if (action.label === "Rebuild Message" && onRegenerateSermon) {
      onRegenerateSermon(corrections);
    } else {
      sendMessage(action.prompt);
    }
    setShowQuickActions(false);
  };

  const visibleDraftSections = draftSections.filter(s => s.visible && s.content.trim().length > 0);

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-card/60 to-card/30">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-border/15 bg-card/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center shadow-sm">
            <Sparkles className="h-4 w-4 text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground tracking-tight">Voice Coach</p>
            <p className="text-[11px] text-muted-foreground truncate">
              {isStreaming ? "Responding…" : isRegenerating ? "Rebuilding…" : isGenerating ? "Preparing your message…" : hasSermon ? "Live coaching active" : "Ready to build"}
            </p>
          </div>
          {messages.length >= 2 && onConvertToDraft && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleConvertToDraft}
              className="text-[11px] gap-1.5 border-accent/20 text-accent hover:bg-accent/10 rounded-lg h-8"
            >
              <Wand2 className="h-3 w-3" /> To Notes
            </Button>
          )}
        </div>

        {hasSermon && sermon && (
          <div className="mt-2.5 flex items-center gap-2 text-[10px] text-muted-foreground">
            {sermon.scriptureText && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent/8 text-accent/80">
                <BookOpen className="h-2.5 w-2.5" />
                {sermon.scriptureText.slice(0, 40)}{sermon.scriptureText.length > 40 ? "…" : ""}
              </span>
            )}
            {corrections.length > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-muted/30">
                {corrections.length} coaching input{corrections.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
        {messages.length === 0 && !isGenerating ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 py-8">
            <div className="relative">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-accent/15 to-accent/5 flex items-center justify-center shadow-sm">
                <Sparkles className="h-7 w-7 text-accent/70" />
              </div>
              <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-accent/20 animate-pulse" />
            </div>
            <div className="space-y-2">
              <p className="text-base font-semibold text-foreground tracking-tight">
                {hasSermon ? "Let's Refine This Message" : "What's On Your Heart?"}
              </p>
              <p className="text-sm text-muted-foreground max-w-[280px] leading-relaxed">
                {hasSermon
                  ? "Challenge, reshape, or deepen any part of this message. I'll work with you until it feels right."
                  : "Share a burden, scripture, or direction. We'll build the message together, one conversation at a time."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full max-w-sm">
              {STARTER_PROMPTS.map(({ label, icon: Icon }, i) => (
                <button
                  key={i}
                  onClick={() => setInput(label)}
                  className="flex items-center gap-2 text-left text-[12px] px-3.5 py-2.5 rounded-xl bg-muted/20 border border-border/10 text-muted-foreground hover:bg-accent/8 hover:text-accent hover:border-accent/15 transition-all duration-200"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <div key={i} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[88%] rounded-2xl transition-all duration-200",
                  msg.role === "user"
                    ? "bg-accent text-accent-foreground px-4 py-3 shadow-sm"
                    : "bg-card/80 border border-border/15 text-foreground px-4 py-3.5 shadow-sm"
                )}>
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm prose-invert max-w-none text-[13px] leading-relaxed [&_p]:mb-2 [&_p:last-child]:mb-0 [&_strong]:text-foreground [&_li]:text-foreground/90">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-[13px] leading-relaxed">{msg.content}</p>
                  )}

                  {/* Actions on assistant messages */}
                  {msg.role === "assistant" && onSendToSection && !isStreaming && (
                    <div className="mt-3 pt-2.5 border-t border-border/10">
                      {selectedMsgIdx === i && sendToTarget === "choosing" ? (
                        <div className="space-y-1.5">
                          <p className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium">Send to section</p>
                          <div className="flex flex-wrap gap-1">
                            {SECTION_TARGETS.map(t => {
                              const section = draftSections.find(s => s.id === t.id);
                              const hasContent = section?.content?.trim();
                              return (
                                <button
                                  key={t.id}
                                  onClick={() => handleSendToSection(t.id)}
                                  className={cn(
                                    "text-[10px] px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1",
                                    hasContent
                                      ? "bg-accent/10 text-accent hover:bg-accent/20"
                                      : "bg-muted/20 text-muted-foreground hover:bg-accent/10 hover:text-accent"
                                  )}
                                >
                                  {t.icon} {t.label}
                                  {hasContent && <Replace className="h-2.5 w-2.5 opacity-50" />}
                                </button>
                              );
                            })}
                            <button
                              onClick={() => { setSendToTarget(null); setSelectedMsgIdx(null); }}
                              className="text-[10px] px-2 py-1 text-muted-foreground hover:text-foreground"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => { setSelectedMsgIdx(i); setSendToTarget("choosing"); }}
                            className="text-[10px] text-muted-foreground/70 hover:text-accent transition-colors flex items-center gap-1 group"
                          >
                            <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" /> Send to Draft
                          </button>
                          <button
                            onClick={() => sendMessage("Build from this further")}
                            className="text-[10px] text-muted-foreground/70 hover:text-accent transition-colors flex items-center gap-1"
                          >
                            <Flame className="h-3 w-3" /> Build From This
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Streaming indicator */}
            {isStreaming && messages[messages.length - 1]?.role !== "assistant" && (
              <div className="flex justify-start">
                <div className="bg-card/80 border border-border/15 rounded-2xl px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: "0ms" }} />
                      <div className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: "150ms" }} />
                      <div className="h-1.5 w-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                    <span className="text-[11px] text-muted-foreground">Coach is shaping a response…</span>
                  </div>
                </div>
              </div>
            )}

            {/* Generating indicator */}
            {isGenerating && (
              <div className="flex justify-start">
                <div className="bg-accent/5 border border-accent/15 rounded-2xl px-4 py-3.5 flex items-center gap-3 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <div>
                    <span className="text-sm text-foreground font-medium">Preparing your message…</span>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Working through the burden, structure, and voice</p>
                  </div>
                </div>
              </div>
            )}

            {/* Regenerating indicator */}
            {isRegenerating && (
              <div className="flex justify-start">
                <div className="bg-accent/5 border border-accent/15 rounded-2xl px-4 py-3.5 flex items-center gap-3 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <div>
                    <span className="text-sm text-foreground font-medium">Rebuilding with your coaching…</span>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Applying corrections and preserving your direction</p>
                  </div>
                </div>
              </div>
            )}

            {/* Rebuild actions */}
            {hasSermon && corrections.length > 0 && !isStreaming && !isRegenerating && (
              <div className="rounded-xl bg-gradient-to-r from-accent/5 to-transparent border border-accent/10 p-3.5 space-y-2.5">
                <p className="text-[10px] text-accent/70 uppercase tracking-[0.12em] font-semibold">Apply Coaching</p>
                <div className="flex flex-wrap gap-1.5">
                  {onRegenerateSermon && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onRegenerateSermon(corrections)}
                      disabled={isRegenerating}
                      className="text-[11px] gap-1.5 bg-accent/10 border-accent/20 text-accent hover:bg-accent/20 rounded-lg h-7"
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
                          className="text-[11px] gap-1 border-border/20 text-muted-foreground hover:bg-muted/20 hover:text-foreground rounded-lg h-7"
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

      {/* ═══ LIVE DRAFT PREVIEW ═══ */}
      {draftHasContent && (
        <div className="border-t border-border/15 bg-card/50 backdrop-blur-sm">
          <button
            onClick={() => setShowLiveDraft(!showLiveDraft)}
            className="w-full flex items-center justify-between px-4 py-2 hover:bg-muted/10 transition-colors"
          >
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-accent/60" />
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Current Draft
              </span>
              <span className="text-[10px] text-accent/60 bg-accent/8 px-1.5 py-0.5 rounded-md">
                {visibleDraftSections.length} section{visibleDraftSections.length !== 1 ? "s" : ""}
              </span>
            </div>
            {showLiveDraft ? (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/50" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5 text-muted-foreground/50" />
            )}
          </button>

          {showLiveDraft && (
            <div className="max-h-[220px] overflow-y-auto px-3 pb-3 space-y-1.5">
              {visibleDraftSections.map(section => {
                const target = SECTION_TARGETS.find(t => t.id === section.id);
                const isFlashing = flashSection === section.id;
                return (
                  <div
                    key={section.id}
                    className={cn(
                      "rounded-lg border px-3 py-2 transition-all duration-500",
                      isFlashing
                        ? "border-accent/40 bg-accent/10 shadow-[0_0_12px_hsl(var(--accent)/0.15)]"
                        : "border-border/10 bg-card/30"
                    )}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px]">{target?.icon || section.icon}</span>
                      <span className="text-[10px] font-semibold text-muted-foreground/80 uppercase tracking-wider">
                        {section.label}
                      </span>
                      {isFlashing && (
                        <span className="text-[9px] text-accent font-medium flex items-center gap-0.5 ml-auto animate-fade-in">
                          <Check className="h-2.5 w-2.5" /> Updated
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-foreground/70 leading-relaxed line-clamp-3 whitespace-pre-line">
                      {section.content}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quick actions bar */}
      {hasSermon && showQuickActions && (
        <div className="px-4 py-2 border-t border-border/10 bg-card/40">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_ACTIONS.map((action, i) => (
              <button
                key={i}
                onClick={() => handleQuickAction(action)}
                className="text-[11px] px-3 py-1.5 rounded-lg bg-muted/20 border border-border/10 text-muted-foreground hover:bg-accent/10 hover:text-accent hover:border-accent/15 transition-all"
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="px-4 py-3 border-t border-border/15 bg-card/50 backdrop-blur-sm">
        {hasSermon && (
          <button
            onClick={() => setShowQuickActions(!showQuickActions)}
            className={cn(
              "mb-2 text-[10px] font-medium uppercase tracking-wider transition-colors",
              showQuickActions ? "text-accent" : "text-muted-foreground/60 hover:text-muted-foreground"
            )}
          >
            {showQuickActions ? "▾ Hide Quick Actions" : "▸ Quick Actions"}
          </button>
        )}
        <div className="flex items-end gap-2">
          <MicButton
            onTranscript={(text) => setInput(prev => prev ? prev + " " + text : text)}
            className="shrink-0 self-end mb-0.5"
          />
          <div className="flex-1 relative">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={hasSermon ? "Challenge, refine, or reshape…" : "Share your burden, scripture, or direction…"}
              className="min-h-[44px] max-h-[120px] text-sm resize-none rounded-xl pr-12 bg-muted/20 border-border/15 focus:border-accent/30 focus:ring-accent/10"
              rows={1}
            />
          </div>
          <Button
            size="icon"
            onClick={() => sendMessage()}
            disabled={!input.trim() || isStreaming}
            className="shrink-0 h-10 w-10 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm"
          >
            {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
