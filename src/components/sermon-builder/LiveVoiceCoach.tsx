import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Send, Loader2, MessageCircle, ChevronDown, RefreshCw, RotateCcw, Check, Save, ArrowDown, Zap } from "lucide-react";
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

/* ─── Section definitions ─── */
import { COACH_SECTION_CHIPS } from "@/components/icons/SectionIcons";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

const SECTION_CHIPS = COACH_SECTION_CHIPS;

const STARTER_PROMPTS = [
  "Why did you start the message this way?",
  "This opening feels too soft — explain your reasoning.",
  "The tone feels too polished. What were you trying to preserve?",
  "You moved through the tension too quickly.",
  "Where was the system uncertain in this build?",
  "This doesn't sound like how I would expose this issue.",
];

/* ─── Helpers ─── */
function getNextSections(sectionId: string): string[] {
  const ids = SECTION_CHIPS.map(s => s.id) as string[];
  const idx = ids.indexOf(sectionId);
  if (idx === -1) return [];
  return ids.slice(idx + 1);
}

function getSectionLabel(id: string): string {
  return SECTION_CHIPS.find(s => s.id === id)?.label || id;
}

/* ─── Regeneration status messages ─── */
const REGEN_STATUS_MESSAGES = [
  "Rebuilding with your updated coaching…",
  "Applying live voice adjustments…",
  "Reworking message flow from your revised direction…",
  "Regenerating with your new guidance…",
];

export default function LiveVoiceCoach({ sermon, sermonId, className, onRegenerateSection, onRegenerateSermon, isRegenerating }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sectionFocus, setSectionFocus] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [coachAdjustmentsCaptured, setCoachAdjustmentsCaptured] = useState(false);
  const [lastRegenResult, setLastRegenResult] = useState<{ section?: string; type: "section" | "full" } | null>(null);
  const [showProfileChoice, setShowProfileChoice] = useState(false);
  const [regenStatusMsg, setRegenStatusMsg] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const userMessageCount = messages.filter(m => m.role === "user").length;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, coachAdjustmentsCaptured]);

  // Pick a random regen status message when regenerating starts
  useEffect(() => {
    if (isRegenerating) {
      setRegenStatusMsg(REGEN_STATUS_MESSAGES[Math.floor(Math.random() * REGEN_STATUS_MESSAGES.length)]);
      setLastRegenResult(null);
    }
  }, [isRegenerating]);

  // Detect if user feedback might be profile-level
  const detectProfileLevel = useCallback((text: string): boolean => {
    const profileSignals = [
      /i never want/i, /i always want/i, /i don't use/i, /i never use/i,
      /i usually/i, /going forward/i, /from now on/i, /every time/i,
      /my style/i, /my voice/i, /how i preach/i, /how i teach/i,
    ];
    return profileSignals.some(r => r.test(text));
  }, []);

  const corrections = useMemo(() =>
    messages.filter(m => m.role === "user").map(m => m.content),
    [messages]
  );

  /* ─── Send message to Live Voice Coach ─── */
  const sendMessage = useCallback(async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isStreaming) return;

    const userMsg: Message = { role: "user", content: msgText };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsStreaming(true);
    setCoachAdjustmentsCaptured(false);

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

      // AUTO-INGEST REMOVED 2026-12-12.
      //
      // This fired ingest_correction on EVERY chat message over 20 characters,
      // filing each one into correction_memory as a "conversational" correction.
      // It produced 82 rows for this owner that are not corrections at all —
      // questions ("are you pulling from my knowledge base?"), a sermon brief for
      // a different message, and compliments ("great change and great output").
      // Measured: 29,146 chars averaging 353 each.
      //
      // That is not a learning loop, it is a transcript. Feeding it into
      // generation would inject other sermons' briefs and unanswered questions
      // into the prompt as if they were standing rules about his voice.
      //
      // Long-term rules now come only from the deliberate path: the coach detects
      // a reusable preference, the preacher confirms it in PromotePanel, and
      // promote_correction classifies it into a clean restatement before storing.
      // That path already produced the only two usable rules on file.
      if (msgText.length > 20) {
        // Show the action bar after meaningful feedback
        setCoachAdjustmentsCaptured(true);

        // Detect if this might be profile-level
        if (detectProfileLevel(msgText)) {
          setShowProfileChoice(true);
        }
      }
    } catch (e: any) {
      toast.error(displayError(e, "Failed to get response"));
      if (!assistantContent) {
        setMessages(prev => prev.slice(0, -1));
      }
    } finally {
      setIsStreaming(false);
    }
  }, [input, messages, sermon, sermonId, sectionFocus, isStreaming, detectProfileLevel]);

  /* ─── Regeneration handlers ─── */
  const handleRegenSection = useCallback(async (section: string) => {
    if (!onRegenerateSection) return;
    try {
      await onRegenerateSection(section, corrections);
      setLastRegenResult({ section, type: "section" });
      setCoachAdjustmentsCaptured(false);
    } catch {
      // Error already toasted in parent
    }
  }, [onRegenerateSection, corrections]);

  const handleRegenFull = useCallback(async () => {
    if (!onRegenerateSermon) return;
    try {
      await onRegenerateSermon(corrections);
      setLastRegenResult({ type: "full" });
      setCoachAdjustmentsCaptured(false);
    } catch {
      // Error already toasted in parent
    }
  }, [onRegenerateSermon, corrections]);

  const handleSaveAsPreference = useCallback(async () => {
    try {
      await invokeEdgeFunction("voice-coach", {
          action: "ingest_correction",
          sermon_id: sermonId,
          correction_text: corrections.join(" | "),
          correction_type: "profile_preference",
          target_section: sectionFocus,
        }, TIMEOUT.INTERACTIVE);
      toast.success("Saved as an ongoing voice preference");
      setShowProfileChoice(false);
    } catch {
      toast.error("Could not save preference");
    }
  }, [corrections, sermonId, sectionFocus]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  /* ─── Compute smart action buttons based on section focus ─── */
  const actionButtons = useMemo(() => {
    const btns: { label: string; icon: React.ReactNode; action: () => void; variant: "primary" | "secondary" }[] = [];

    if (sectionFocus && onRegenerateSection) {
      btns.push({
        label: `Rebuild ${getSectionLabel(sectionFocus)}`,
        icon: <RotateCcw className="h-3.5 w-3.5" />,
        action: () => handleRegenSection(sectionFocus),
        variant: "primary",
      });

      // "Rebuild from here" — section + following
      const nextSections = getNextSections(sectionFocus);
      if (nextSections.length > 0) {
        btns.push({
          label: `Rebuild ${getSectionLabel(sectionFocus)} + Following`,
          icon: <ArrowDown className="h-3.5 w-3.5" />,
          action: () => handleRegenSection(sectionFocus),
          variant: "secondary",
        });
      }
    }

    if (onRegenerateSermon) {
      btns.push({
        label: "Rebuild Full Message",
        icon: <RefreshCw className="h-3.5 w-3.5" />,
        action: handleRegenFull,
        variant: sectionFocus ? "secondary" : "primary",
      });
    }

    return btns;
  }, [sectionFocus, onRegenerateSection, onRegenerateSermon, handleRegenSection, handleRegenFull]);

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
          {coachAdjustmentsCaptured && !isRegenerating && (
            <span className="ml-2 text-[10px] bg-accent/15 text-accent px-2 py-0.5 rounded-full font-medium animate-fade-in">
              Adjustments Ready
            </span>
          )}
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
                  <s.Icon className="h-3 w-3 inline mr-0.5" /> {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages area */}
          <div ref={scrollRef} className="h-[380px] overflow-y-auto px-5 py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center">
                  <MessageCircle className="h-5 w-5 text-accent" />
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
              <>
                {messages.map((msg, i) => (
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
                ))}

                {/* Streaming indicator */}
                {isStreaming && messages[messages.length - 1]?.role !== "assistant" && (
                  <div className="flex justify-start">
                    <div className="bg-muted/30 rounded-2xl px-4 py-3">
                      <Loader2 className="h-4 w-4 animate-spin text-accent" />
                    </div>
                  </div>
                )}

                {/* ═══ Regenerating status ═══ */}
                {isRegenerating && (
                  <div className="animate-fade-in mt-3">
                    <div className="rounded-xl bg-accent/5 border border-accent/20 p-4 flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-accent/15 flex items-center justify-center shrink-0">
                        <Loader2 className="h-4 w-4 text-accent animate-spin" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{regenStatusMsg}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Your coaching feedback is being applied to the draft</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ═══ Regeneration complete confirmation ═══ */}
                {lastRegenResult && !isRegenerating && (
                  <div className="animate-fade-in mt-3">
                    <div className="rounded-xl bg-accent/5 border border-accent/20 p-4 flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-accent/15 flex items-center justify-center shrink-0">
                        <Check className="h-4 w-4 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {lastRegenResult.type === "full"
                            ? "Full message rebuilt with your coaching"
                            : `${getSectionLabel(lastRegenResult.section || "")} rebuilt with your coaching`}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Updated by Live Coach · Scroll up to review the changes</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ═══ PREMIUM ACTION BAR — Coach Adjustments Captured ═══ */}
                {coachAdjustmentsCaptured && !isStreaming && !isRegenerating && userMessageCount >= 1 && (
                  <div className="animate-fade-in mt-3">
                    <div className="rounded-xl bg-gradient-to-br from-accent/8 to-accent/3 border border-accent/20 p-4 space-y-3">
                      {/* Header */}
                      <div className="flex items-center gap-2.5">
                        <div className="h-6 w-6 rounded-full bg-accent/20 flex items-center justify-center">
                          <Zap className="h-3.5 w-3.5 text-accent" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-foreground tracking-wide">Updated Direction Ready</p>
                          <p className="text-[10px] text-muted-foreground">
                            Your live feedback has been applied. Choose what to rebuild.
                          </p>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap gap-2">
                        {actionButtons.map((btn, i) => (
                          <Button
                            key={i}
                            size="sm"
                            variant="outline"
                            disabled={isRegenerating}
                            onClick={btn.action}
                            className={`text-xs gap-1.5 transition-all ${
                              btn.variant === "primary"
                                ? "bg-accent/15 border-accent/30 text-accent hover:bg-accent/25 font-medium"
                                : "border-border/40 text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                            }`}
                          >
                            {btn.icon}
                            {btn.label}
                          </Button>
                        ))}
                      </div>

                      {/* Session vs Profile choice */}
                      {showProfileChoice && (
                        <div className="pt-2 border-t border-border/20 space-y-2 animate-fade-in">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
                            Apply this change to:
                          </p>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setShowProfileChoice(false)}
                              className="text-xs gap-1.5 border-border/40 text-muted-foreground hover:bg-muted/30"
                            >
                              <Check className="h-3 w-3" />
                              This message only
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleSaveAsPreference}
                              className="text-xs gap-1.5 bg-accent/10 border-accent/30 text-accent hover:bg-accent/20 font-medium"
                            >
                              <Save className="h-3 w-3" />
                              Remember in my voice
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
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
                placeholder={sectionFocus ? `Ask about the ${getSectionLabel(sectionFocus)} section...` : "Why did you build it this way? What feels off?"}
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
