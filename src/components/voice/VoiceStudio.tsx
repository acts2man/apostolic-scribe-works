import { useState, useEffect, useRef } from "react";
import {
  MessageSquare, Send, Ungroup, RotateCcw, Mic2, BookOpen,
  Waypoints, ChevronsUp, ArrowRight, Anchor, TrendingUp, Zap, Eye,
  GitBranch, CheckCircle2, XCircle, AlertCircle, Save, Clock,
} from "lucide-react";
import MicButton from "@/components/ui/MicButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useVoiceStudio, getMaturityLabel, type StudioMessage } from "@/hooks/useVoiceStudio";
import ReactMarkdown from "react-markdown";

const QUICK_ACTIONS = [
  { label: "Ask About My Voice", icon: Mic2, prompt: "What do you know about my preaching style? Summarize my voice profile in a way that helps me understand how the system sees me." },
  { label: "Test an Opening", icon: BookOpen, prompt: "Generate an opening paragraph for a message — write it in my voice based on what you know about how I begin messages." },
  { label: "Test a Mid-Message", icon: Waypoints, prompt: "Write a mid-message paragraph in my voice. Show how I would develop a concept and build tension." },
  { label: "Test a Closing", icon: ChevronsUp, prompt: "Write a closing / altar call in my voice. Show how I bring a message to its conclusion." },
  { label: "Show My Gaps", icon: TrendingUp, prompt: "What are the gaps or underdeveloped areas in my voice profile? Where could my preaching voice grow stronger?" },
  { label: "Compare Styles", icon: GitBranch, prompt: "Show me two different ways I might open a message — one that matches my current profile closely and one that lightly strengthens a gap area. Explain the difference." },
];

function MessageBubble({ message }: { message: StudioMessage }) {
  const isUser = message.role === "user";
  const [showTrace, setShowTrace] = useState(false);

  return (
    <div className={cn("flex gap-3 mb-4", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center mt-1">
          <Ungroup className="h-4 w-4 text-accent" />
        </div>
      )}
      <div className={cn(
        "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
        isUser
          ? "bg-accent/15 text-foreground border border-accent/20"
          : "bg-card/80 text-foreground border border-border/40"
      )}>
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1.5 prose-li:my-0.5 prose-headings:mt-3 prose-headings:mb-1.5">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}
        {message.profileUpdated && (
          <div className="mt-2 pt-2 border-t border-accent/20 flex items-center gap-1.5">
            <Anchor className="h-3 w-3 text-accent" />
            <span className="text-[11px] text-accent font-medium">Profile refined</span>
            {message.updateNotes && (
              <span className="text-[11px] text-muted-foreground ml-1">— {message.updateNotes}</span>
            )}
          </div>
        )}
        {/* Trace toggle for assistant messages */}
        {!isUser && message.trace && (
          <div className="mt-2 pt-2 border-t border-border/20">
            <button
              onClick={() => setShowTrace(!showTrace)}
              className="flex items-center gap-1 text-[10px] text-muted-foreground/60 hover:text-muted-foreground transition-colors"
            >
              <Eye className="h-3 w-3" />
              {showTrace ? "Hide reasoning" : "Why this answer?"}
            </button>
            {showTrace && message.trace && (
              <div className="mt-1.5 text-[10px] text-muted-foreground/70 space-y-0.5">
                {message.trace.response_type && (
                  <p>Response type: <span className="text-muted-foreground">{message.trace.response_type}</span></p>
                )}
                {message.trace.confidence_level && (
                  <p>Confidence: <span className="text-muted-foreground">{message.trace.confidence_level}</span></p>
                )}
                {message.trace.context_sources_used?.length ? (
                  <p>Sources: <span className="text-muted-foreground">{message.trace.context_sources_used.join(", ")}</span></p>
                ) : null}
                {message.trace.traits_applied?.length ? (
                  <p>Traits: <span className="text-muted-foreground">{message.trace.traits_applied.slice(0, 5).join(", ")}</span></p>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>
      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-foreground/10 flex items-center justify-center mt-1">
          <MessageSquare className="h-4 w-4 text-foreground/60" />
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4 justify-start">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center mt-1">
        <Ungroup className="h-4 w-4 text-accent animate-pulse" />
      </div>
      <div className="bg-card/80 border border-border/40 rounded-2xl px-4 py-3">
        <div className="flex gap-1.5">
          <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </div>
  );
}

export default function VoiceStudio() {
  const {
    messages, isLoading, summary, isSummaryLoading,
    sessionState, sendMessage, loadSummary, clearConversation,
    isSessionLoading, isRestored, isSaving, lastSaved,
  } = useVoiceStudio();

  const [input, setInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { loadSummary(); }, [loadSummary]);

  useEffect(() => {
    if (scrollRef.current) {
      const el = scrollRef.current.querySelector("[data-radix-scroll-area-viewport]");
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = () => {
    if (!input.trim() || isLoading) return;
    sendMessage(input.trim());
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const maturity = getMaturityLabel(summary?.confidence_stage || "none");
  const hasSessionActivity = sessionState.correction_count > 0 || sessionState.confirmation_count > 0;

  return (
    <div className="space-y-6">
      {/* ── Profile Maturity Bar ── */}
      <div className="rounded-2xl border border-border/40 bg-card/50 p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <Zap className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-semibold text-foreground">Voice Studio</h3>
          </div>
          {messages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearConversation} className="text-xs text-muted-foreground hover:text-foreground gap-1.5 h-7">
              <RotateCcw className="h-3 w-3" /> New Session
            </Button>
          )}
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <span className={cn("text-xs font-medium", maturity.color)}>{maturity.label}</span>
            {summary && summary.overall_confidence > 0 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5">{summary.overall_confidence}%</Badge>
            )}
          </div>
          {summary && (
            <div className="flex gap-3 text-[11px] text-muted-foreground">
              {summary.total_uploads > 0 && <span>{summary.total_uploads} uploads</span>}
              {summary.total_corrections > 0 && <span>{summary.total_corrections} corrections</span>}
              {summary.total_preferences > 0 && <span>{summary.total_preferences} preferences</span>}
            </div>
          )}
        </div>

        {/* Uncertainties */}
        {summary?.uncertainties && summary.uncertainties.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            <AlertCircle className="h-3 w-3 text-muted-foreground/50" />
            <span className="text-[10px] text-muted-foreground/60">Still learning:</span>
            {summary.uncertainties.slice(0, 5).map((u) => (
              <Badge key={u} variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-border/30 text-muted-foreground/50">
                {u.replace(/_/g, " ")}
              </Badge>
            ))}
          </div>
        )}

        {/* Session activity */}
        {hasSessionActivity && (
          <div className="mt-2 pt-2 border-t border-border/20 flex items-center gap-3 text-[10px] text-muted-foreground/60">
            <span className="font-medium text-muted-foreground/80">This session:</span>
            {sessionState.correction_count > 0 && (
              <span className="flex items-center gap-1"><XCircle className="h-3 w-3 text-orange-400/60" />{sessionState.correction_count} corrections</span>
            )}
            {sessionState.confirmation_count > 0 && (
              <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-green-400/60" />{sessionState.confirmation_count} confirmations</span>
            )}
            {sessionState.refinement_focus && (
              <span>Focus: {sessionState.refinement_focus}</span>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground/70 mt-2 flex items-center justify-between">
          <span>Have a conversation with the system to test, refine, and strengthen your voice profile.</span>
          {lastSaved && (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground/50">
              {isSaving ? <Clock className="h-3 w-3 animate-pulse" /> : <Save className="h-3 w-3" />}
              {isSaving ? "Saving…" : "Saved"}
            </span>
          )}
        </p>
        {isRestored && messages.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-accent/70">
            <CheckCircle2 className="h-3 w-3" />
            <span>Session restored — continuing where you left off</span>
          </div>
        )}
      </div>

      {/* ── Chat Area ── */}
      <div className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden">
        <ScrollArea ref={scrollRef} className="h-[420px] px-5 pt-5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center">
                <Ungroup className="h-7 w-7 text-accent" />
              </div>
              <div className="space-y-2 max-w-md">
                <h3 className="text-base font-semibold text-foreground">Voice Studio</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Ask about your voice, test openings and closings, refine your style, or explore what the system has learned about you.
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 w-full max-w-lg pt-2">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => sendMessage(action.prompt)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border/40 bg-card/50 hover:bg-accent/5 hover:border-accent/30 transition-all text-left group"
                  >
                    <action.icon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-accent transition-colors flex-shrink-0" />
                    <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">{action.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="pb-4">
              {messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)}
              {isLoading && <TypingIndicator />}
            </div>
          )}
        </ScrollArea>

        <div className="border-t border-border/40 p-4">
          <div className="flex gap-2 items-end">
            {isRecording ? (
              <div className="flex-1">
                <MicButton
                  onTranscript={(text) => {
                    setInput((prev) => (prev ? prev + " " + text : text));
                    setIsRecording(false);
                  }}
                  onStream={(s) => setIsRecording(!!s)}
                  className="w-full h-11"
                  size="icon"
                />
              </div>
            ) : (
              <>
                <MicButton
                  onTranscript={(text) => {
                    setInput((prev) => (prev ? prev + " " + text : text));
                    setIsRecording(false);
                  }}
                  onStream={(s) => setIsRecording(!!s)}
                  className="h-11 w-11 rounded-xl flex-shrink-0"
                  size="icon"
                />
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about your voice, test a sample, or refine your profile..."
                  className="min-h-[44px] max-h-[120px] resize-none rounded-xl border-border/40 bg-background/50 text-sm"
                  rows={1}
                  disabled={isLoading}
                />
                <Button onClick={handleSend} disabled={!input.trim() || isLoading} size="icon" className="h-11 w-11 rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground flex-shrink-0">
                  <Send className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
          {messages.length > 0 && (
            <div className="flex gap-1.5 mt-2.5 flex-wrap">
              {QUICK_ACTIONS.slice(0, 4).map((action) => (
                <button key={action.label} onClick={() => sendMessage(action.prompt)} disabled={isLoading}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-border/30 text-muted-foreground hover:text-foreground hover:border-accent/30 hover:bg-accent/5 transition-all disabled:opacity-50">
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
