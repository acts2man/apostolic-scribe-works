import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Send, Mic, X, Loader2, ArrowRight, PenLine, BookOpen, ChevronsUp, HandHeart, MessageSquare, Zap, Replace, Check, MoreHorizontal, RefreshCw, MessageSquarePlus, Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import MicButton from "@/components/ui/MicButton";
import AudioWaveform from "@/components/ui/AudioWaveform";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import type { DraftSection } from "./DraftCanvas";
import KbProofPanel, { type KbProofEntry } from "./KbProofPanel";
import PromotePanel, { type PromoteSuggestion } from "./PromotePanel";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SermonBlock {
  section: string;
  content: string;
}

interface KbUsage {
  used: boolean;
  count: number;
  /** Rich proof — title, excerpt, relevance, and "applied" sentence per entry. */
  entries: KbProofEntry[];
}

interface Message {
  role: "user" | "assistant";
  content: string;
  sermonBlocks?: SermonBlock[];
  kbUsage?: KbUsage;
  /** Set when the model flagged this turn as containing reusable long-term guidance. */
  promote?: PromoteSuggestion;
  /** The user message that produced this assistant response — needed for promotion. */
  triggeringUserMessage?: string;
}

type PendingAction =
  | { type: "retone-whole" }
  | { type: "retone-section" }
  | { type: "add-section" }
  | { type: "weave-section"; sectionId: string | null }
  | null;

/** Held when sermon-chat returns clarify_with_user. User confirms (Yes) or
 *  cancels (No). On confirm, the stored pending tool fires the action. */
type PendingConfirmation = {
  messageToUser: string;
  pendingTool: "retone_section" | "add_to_section" | "weave_in_section" | "retone_whole_message";
  pendingArgs: Record<string, unknown>;
} | null;

interface Props {
  sermon: GeneratedSermon | null;
  sermonId?: string | null;
  onRegenerateSection?: (section: string, corrections: string[]) => Promise<void>;
  onRegenerateSermon?: (corrections: string[]) => Promise<void>;
  isRegenerating?: boolean;
  /** Progress label shown during whole-message re-tone loop ("Re-toning Context — 2 of 6"). */
  regenProgressLabel?: string | null;
  onSendToSection?: (sectionId: string, content: string) => void;
  draftSections: DraftSection[];
  onInitialBuild?: (prompt: string) => void;
  isGenerating?: boolean;
  onConvertToDraft?: (sections: Partial<Record<string, string>>) => void;
  onRequestSectionRefine?: (sectionId: string, instruction: string, editType?: "retone" | "add" | "weave", textToWeave?: string) => Promise<void> | void;
  /** Loops a retone refine across all populated sections with the given instruction. */
  onRetoneWholeMessage?: (instruction: string) => Promise<void> | void;
  /** Triggered when the assistant should auto-collapse back to its compact state. */
  onAutoCollapse?: () => void;
  /** When this object reference changes (new key), the panel auto-sends the text as an assistant prompt. */
  pendingAutoPrompt?: { text: string; key: number } | null;
}

import { SECTION_TARGET_CONFIG } from "@/components/icons/SectionIcons";

const SECTION_TARGETS = SECTION_TARGET_CONFIG;

const STARTER_PROMPTS = [
  { label: "I have a burden about…", icon: HandHeart },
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

// ── Light keyword scope detection (fallback when no chip is selected) ──────────
function detectScopeFromText(text: string): "whole" | "section" | "ambiguous" {
  const lower = text.toLowerCase();
  const WHOLE_KEYWORDS = [
    "entire message", "whole message", "whole sermon", "entire sermon",
    "all sections", "throughout", "this message for", "this sermon for",
    "re-tone this for", "retone this for", "adjust this for",
  ];
  const SECTION_KEYWORDS = [
    "opening", "context", "background", "tension", "problem", "the problem",
    "revelation", "truth", "main point", "application", "apply", "response",
    "prophetic build", "prophetic", "altar call", "altar", "closing", "close",
    "intro", "introduction", "hook",
  ];
  if (WHOLE_KEYWORDS.some(k => lower.includes(k))) return "whole";
  if (SECTION_KEYWORDS.some(k => lower.includes(k))) return "section";
  return "ambiguous";
}

function detectEditTypeFromText(text: string): "retone" | "add" {
  const lower = text.toLowerCase();
  // "weave" is never auto-detected — chip only
  const ADD_KEYWORDS = ["add ", "add a", "include ", "insert ", "work in ", "also add", "additionally"];
  return ADD_KEYWORDS.some(k => lower.includes(k)) ? "add" : "retone";
}

export default function CoachPanel({
  sermon, sermonId, onRegenerateSection, onRegenerateSermon,
  isRegenerating, regenProgressLabel, onSendToSection, draftSections, onInitialBuild, isGenerating,
  onConvertToDraft, onRequestSectionRefine, onRetoneWholeMessage, onAutoCollapse, pendingAutoPrompt,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [thinkingPhase, setThinkingPhase] = useState<string | null>(null);
  const [sendToTarget, setSendToTarget] = useState<string | null>(null);
  const [selectedMsgIdx, setSelectedMsgIdx] = useState<number | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation>(null);
  const [flashSection, setFlashSection] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  // Visible (paced) content for the currently-streaming assistant message — for word-by-word reveal
  const [visibleStreamContent, setVisibleStreamContent] = useState<string>("");
  const targetStreamContentRef = useRef<string>("");
  const visibleStreamLenRef = useRef<number>(0);
  const paceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasSermon = !!sermon?.scriptureText;

  // ── Persistent per-sermon coaching thread ──
  // Conversation history persists across collapse, view-switches, and reloads,
  // tied to the active sermon. Only an explicit "New Conversation" / "Clear"
  // resets it. When no sermon is active yet, falls back to a single ephemeral
  // workspace key so the burden-conversation pre-build still survives reloads.
  const workspaceKey = useMemo(
    () => sermonId ? `voice_coach:${sermonId}` : "voice_coach:unbound",
    [sermonId]
  );
  const coachSession = useWorkspaceSession({
    sessionType: "voice_studio",
    workspaceKey,
    debounceMs: 1200,
  });
  const hasRestoredRef = useRef<string | null>(null);

  // Restore messages when the persisted session loads (or when the active sermon changes)
  useEffect(() => {
    if (coachSession.isLoading) return;
    // Reset restoration tracking when the workspace key changes
    if (hasRestoredRef.current !== workspaceKey) {
      hasRestoredRef.current = workspaceKey;
      const history = coachSession.session?.conversation_history;
      if (Array.isArray(history) && history.length > 0) {
        // Hydrate prior thread (skip placeholder/in-flight assistant messages)
        const hydrated = history.filter((m: any) =>
          m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
        ) as Message[];
        setMessages(hydrated);
      } else {
        setMessages([]);
      }
    }
  }, [workspaceKey, coachSession.isLoading, coachSession.session]);

  // Auto-persist conversation whenever messages change (debounced inside the hook).
  // We avoid persisting empty threads and skip while a stream is in flight to avoid
  // saving the half-empty assistant placeholder.
  useEffect(() => {
    if (coachSession.isLoading) return;
    if (hasRestoredRef.current !== workspaceKey) return;
    if (isStreaming) return;
    if (messages.length === 0 && !coachSession.session) return;
    coachSession.saveSession({
      conversation_history: messages,
      title: sermon?.title
        ? `Message Assistant — ${sermon.title}`
        : messages.length > 0 ? "Message Assistant Thread" : "Message Assistant",
      current_focus: sermon?.scriptureText || null,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, isStreaming, workspaceKey, coachSession.isLoading]);

  // ── Word-by-word pacer: reveals assistant content at a natural reading cadence ──
  // We pace ~1 character every ~18ms (~55 cps / ~10 wps) so the reveal is clearly visible
  // even when the network response arrives in one burst.
  const startPacer = useCallback(() => {
    if (paceTimerRef.current) return;
    paceTimerRef.current = setInterval(() => {
      const target = targetStreamContentRef.current;
      const cur = visibleStreamLenRef.current;
      if (cur >= target.length) return;
      // Reveal 1–2 chars per tick for a natural typewriter feel
      const step = Math.min(target.length - cur, 1 + Math.floor(Math.random() * 2));
      visibleStreamLenRef.current = cur + step;
      setVisibleStreamContent(target.slice(0, visibleStreamLenRef.current));
    }, 18);
  }, []);

  const stopPacer = useCallback(() => {
    if (paceTimerRef.current) {
      clearInterval(paceTimerRef.current);
      paceTimerRef.current = null;
    }
  }, []);

  // Flush pacer immediately (used only on user-abort or hard error — reveal everything left)
  const flushPacer = useCallback(() => {
    stopPacer();
    const full = targetStreamContentRef.current;
    visibleStreamLenRef.current = full.length;
    setVisibleStreamContent(full);
  }, [stopPacer]);

  // Wait for the pacer to catch up to the full target (so the typewriter remains visible
  // even when the network response arrives in one burst)
  const waitForPacer = useCallback((): Promise<void> => {
    return new Promise((resolve) => {
      const check = () => {
        const target = targetStreamContentRef.current;
        if (visibleStreamLenRef.current >= target.length) {
          resolve();
        } else {
          setTimeout(check, 60);
        }
      };
      check();
    });
  }, []);

  useEffect(() => () => stopPacer(), [stopPacer]);

  // Auto-inject an assistant-side prompt when the pencil "Edit with Assistant"
  // button fires. The prompt appears as an assistant message so the user can
  // reply directly in the input field — no round-trip through the model.
  const lastAutoPromptKeyRef = useRef<number | null>(null);
  useEffect(() => {
    if (!pendingAutoPrompt) return;
    if (lastAutoPromptKeyRef.current === pendingAutoPrompt.key) return;
    lastAutoPromptKeyRef.current = pendingAutoPrompt.key;
    setMessages(prev => [...prev, { role: "assistant", content: pendingAutoPrompt.text }]);
    // Focus input so user can type their refinement immediately
    setTimeout(() => textareaRef.current?.focus(), 50);
  }, [pendingAutoPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isRegenerating]);

  const corrections = useMemo(() =>
    messages.filter(m => m.role === "user").map(m => m.content),
    [messages]
  );

  /** Match the user's plain-English section reference to a draft section id.
   *  Returns null when nothing confidently matches — the caller will ask the user. */
  const getRequestedSectionId = useCallback((text: string): string | null => {
    const lower = text.toLowerCase();

    // 1) Explicit keyword map (per spec).
    const KEYWORD_MAP: Array<{ keywords: string[]; sectionId: string }> = [
      { keywords: ["altar call", "altar", "closing", "close"], sectionId: "altarCall" },
      { keywords: ["prophetic build", "prophetic", "build"], sectionId: "propheticBuild" },
      { keywords: ["application", "apply", "response"], sectionId: "application" },
      { keywords: ["revelation", "truth", "main point"], sectionId: "revelation" },
      { keywords: ["tension", "problem", "press"], sectionId: "tension" },
      { keywords: ["context", "background", "setup"], sectionId: "context" },
      // "opening" / "intro" is conventionally the first spoken section — context.
      { keywords: ["opening", "intro", "introduction", "hook", "start"], sectionId: "context" },
      { keywords: ["scripture", "verse", "passage", "text"], sectionId: "scripture" },
      { keywords: ["apostolic insight", "apostolic"], sectionId: "apostolicInsight" },
      { keywords: ["notes", "extra"], sectionId: "extraNotes" },
    ];

    for (const { keywords, sectionId } of KEYWORD_MAP) {
      if (keywords.some(k => lower.includes(k))) {
        // Prefer the matched section when it exists in the current draft;
        // otherwise fall back to the first visible section with content
        // (so e.g. "opening" works even if `context` is hidden).
        if (draftSections.some(s => s.id === sectionId)) return sectionId;
        return draftSections.find(s => s.content?.trim())?.id || sectionId;
      }
    }

    return null;
  }, [draftSections]);

  // ── Thinking phase labels ──
  const getThinkingLabel = useCallback((msgText: string): string[] => {
    const lower = msgText.toLowerCase();
    if (lower.includes("rebuild") || lower.includes("full message")) 
      return ["Working through the structure…", "Shaping the message…", "Refining voice alignment…"];
    if (lower.includes("opening") || lower.includes("start"))
      return ["Considering the entry point…", "Building the opening…"];
    if (lower.includes("tension") || lower.includes("press"))
      return ["Sitting in the tension…", "Finding the pressure point…"];
    if (lower.includes("revelation") || lower.includes("truth"))
      return ["Uncovering what's underneath…", "Building toward revelation…"];
    if (lower.includes("altar") || lower.includes("close"))
      return ["Working toward the invitation…"];
    if (lower.includes("scripture") || lower.includes("verse"))
      return ["Studying the text…", "Drawing from the passage…"];
    return ["Working through this…"];
  }, []);

  // ── Abort handler ──
  const handleAbort = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  // ── sermon-chat tool dispatch ──
  // Executes the action returned by sermon-chat (or confirmed via clarify_with_user)
  // by routing to the existing refine handlers, which call simple-generate with the
  // canonical doctrinal guardrails from _shared/doctrinal-voice.ts.
  const dispatchSermonChatAction = useCallback(async (
    tool: "retone_section" | "add_to_section" | "weave_in_section" | "retone_whole_message",
    args: Record<string, unknown>,
  ): Promise<string> => {
    if (tool === "retone_whole_message") {
      if (!onRetoneWholeMessage) throw new Error("Whole-message re-tone is not available.");
      await onRetoneWholeMessage((args.instruction as string) ?? "");
      return "All sections updated. The revelation, structure, and scripture are preserved — only the audience-facing language has shifted.";
    }
    if (!onRequestSectionRefine) throw new Error("Section refinement is not available.");
    const sectionId = (args.section_id as string) ?? "";
    if (tool === "retone_section") {
      await onRequestSectionRefine(sectionId, (args.instruction as string) ?? "", "retone");
    } else if (tool === "add_to_section") {
      await onRequestSectionRefine(sectionId, (args.what_to_add as string) ?? "", "add");
    } else if (tool === "weave_in_section") {
      await onRequestSectionRefine(
        sectionId,
        "Integrate the provided text naturally into the existing section, preserving all existing content",
        "weave",
        (args.text_to_weave as string) ?? "",
      );
    }
    const targetLabel = SECTION_TARGETS.find(t => t.id === sectionId)?.label || "section";
    return `${targetLabel} updated.`;
  }, [onRequestSectionRefine, onRetoneWholeMessage]);

  // ── sermon-chat call ──
  // Sends the running conversation + trimmed sermon context to the conversational
  // edge function. Returns { text, tool } — caller decides what to do with each.
  const callSermonChat = useCallback(async (
    convoMessages: Array<{ role: "user" | "assistant"; content: string }>,
  ): Promise<{ text: string; tool: { name: string; input: Record<string, unknown> } | null }> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) throw new Error("Not authenticated");

    const sermonContext = {
      scripture: sermon?.scriptureText ?? "",
      sections: draftSections
        .filter(s => s.content?.trim())
        .map(s => ({ id: s.id, label: s.label, content: s.content })),
    };

    const { data, error } = await supabase.functions.invoke("sermon-chat", {
      body: {
        userId: session.user.id,
        messages: convoMessages,
        sermonContext,
      },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (error) throw error;
    if (!data?.success) throw new Error(data?.error || "Chat failed");
    return { text: data.text || "", tool: data.tool || null };
  }, [sermon?.scriptureText, draftSections]);

  // ── Confirm / cancel a pending clarify_with_user action ──
  const handleConfirmPending = useCallback(async () => {
    if (!pendingConfirmation) return;
    const { pendingTool, pendingArgs } = pendingConfirmation;
    setPendingConfirmation(null);
    setIsStreaming(true);
    try {
      const result = await dispatchSermonChatAction(pendingTool, { ...pendingArgs, expansion_shown: true });
      setMessages(prev => [...prev, { role: "assistant", content: result }]);
      if (onAutoCollapse) setTimeout(() => onAutoCollapse(), 1800);
    } catch (e: any) {
      toast.error(e.message || "Action failed");
    } finally {
      setIsStreaming(false);
    }
  }, [pendingConfirmation, dispatchSermonChatAction, onAutoCollapse]);

  const handleCancelPending = useCallback(() => {
    setPendingConfirmation(null);
    setMessages(prev => [...prev, { role: "assistant", content: "OK — cancelled. Tell me how you'd like to adjust it." }]);
  }, []);

  // ── Streaming chat logic ──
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

    // Start thinking phase — use specific labels for whole-message re-tone chip
    const thinkingLabels = pendingAction?.type === "retone-whole"
      ? ["Reading all sections…", "Preserving the revelation…", "Adjusting tone and voice…"]
      : getThinkingLabel(msgText);
    setThinkingPhase(thinkingLabels[0]);
    let thinkingIdx = 0;
    const thinkingInterval = setInterval(() => {
      thinkingIdx++;
      if (thinkingIdx < thinkingLabels.length) {
        setThinkingPhase(thinkingLabels[thinkingIdx]);
      }
    }, 2200);

    let assistantContent = "";
    const controller = new AbortController();
    abortRef.current = controller;

    // Reset pacer for this turn
    targetStreamContentRef.current = "";
    visibleStreamLenRef.current = 0;
    setVisibleStreamContent("");

    try {
      // ── Resolve intent: chip takes priority over keyword detection ──────────
      let resolvedScope: "whole" | "section" | "ambiguous";
      let resolvedEditType: "retone" | "add" | "weave" = "retone";
      let resolvedSectionId: string | null = null;
      let resolvedTextToWeave: string | undefined;

      if (pendingAction) {
        switch (pendingAction.type) {
          case "retone-whole":
            resolvedScope = "whole";
            resolvedEditType = "retone";
            break;
          case "retone-section":
            resolvedScope = "section";
            resolvedEditType = "retone";
            break;
          case "add-section":
            resolvedScope = "section";
            resolvedEditType = "add";
            break;
          case "weave-section":
            resolvedScope = "section";
            resolvedEditType = "weave";
            resolvedSectionId = pendingAction.sectionId;
            resolvedTextToWeave = msgText;
            break;
        }
      } else {
        // No chip selected — route through sermon-chat conversational layer.
        // sermon-chat decides whether to: ask a question (text), expand a vague
        // instruction (clarify_with_user), or execute (action tool).
        clearInterval(thinkingInterval);
        setThinkingPhase(null);

        const convo = updatedMessages.map(m => ({ role: m.role, content: m.content }));
        const { text, tool } = await callSermonChat(convo);

        if (tool && tool.name === "clarify_with_user") {
          const messageToUser = (tool.input.message_to_user as string) ?? "Want me to proceed?";
          const pendingTool = tool.input.pending_tool as PendingConfirmation extends infer T ? T extends { pendingTool: infer U } ? U : never : never;
          const pendingArgs = (tool.input.pending_args as Record<string, unknown>) ?? {};
          setPendingConfirmation({ messageToUser, pendingTool: pendingTool as any, pendingArgs });
          setMessages(prev => [...prev, { role: "assistant", content: messageToUser, triggeringUserMessage: msgText }]);
          return;
        }

        if (tool && (tool.name === "retone_section" || tool.name === "add_to_section" || tool.name === "weave_in_section" || tool.name === "retone_whole_message")) {
          // Action tool fired directly (instruction was specific enough). Show
          // any text the model added, then execute.
          if (text) {
            setMessages(prev => [...prev, { role: "assistant", content: text, triggeringUserMessage: msgText }]);
          }
          const result = await dispatchSermonChatAction(tool.name, tool.input);
          setMessages(prev => [...prev, { role: "assistant", content: result }]);
          if (onAutoCollapse) setTimeout(() => onAutoCollapse(), 1800);
          return;
        }

        // Pure text reply — no tool fired. Show it.
        setMessages(prev => [...prev, { role: "assistant", content: text || "OK — what would you like to change?", triggeringUserMessage: msgText }]);
        return;
      }

      clearInterval(thinkingInterval);
      setThinkingPhase(null);
      setPendingAction(null);

      // ── Route by scope (chip-driven path) ─────────────────────────────────
      if (resolvedScope === "whole") {
        if (!onRetoneWholeMessage) throw new Error("Message Assistant is not ready for whole-message re-toning.");
        await onRetoneWholeMessage(msgText);
        assistantContent = "All sections updated. The revelation, structure, and scripture are preserved — only the audience-facing language has shifted.";
        setMessages(prev => [...prev, { role: "assistant", content: assistantContent, triggeringUserMessage: msgText }]);
        return;
      }

      // resolvedScope === "section"
      if (!onRequestSectionRefine) throw new Error("Message Assistant is not ready.");
      const targetSectionId = resolvedSectionId ?? getRequestedSectionId(msgText);

      if (!targetSectionId) {
        const verb = resolvedEditType === "add" ? "add to" : "edit";
        const availableLabels = draftSections
          .filter(s => s.visible || s.content?.trim())
          .map(s => s.label)
          .join(", ");
        assistantContent = `Which section should I ${verb}? You can say things like "rewrite the opening", "deepen the revelation", "sharpen the altar call". Available: ${availableLabels || "opening, context, tension, revelation, application, prophetic build, altar call"}.`;
        setMessages(prev => [...prev, { role: "assistant", content: assistantContent, triggeringUserMessage: msgText }]);
        return;
      }

      const resolvedInstruction = resolvedEditType === "weave"
        ? "Integrate the provided text naturally into the existing section, preserving all existing content"
        : msgText;

      const targetLabel = SECTION_TARGETS.find(t => t.id === targetSectionId)?.label || "section";
      await onRequestSectionRefine(targetSectionId, resolvedInstruction, resolvedEditType, resolvedTextToWeave);
      assistantContent = `${targetLabel} updated.`;
      setMessages(prev => [...prev, { role: "assistant", content: assistantContent, triggeringUserMessage: msgText }]);

      if (onAutoCollapse) {
        setTimeout(() => onAutoCollapse(), 1800);
      }
    } catch (e: any) {
      if (e.name === "AbortError") {
        // User interrupted — flush whatever we had so far and commit it
        flushPacer();
        if (assistantContent) {
          setMessages(prev => prev.map((m, i) =>
            i === prev.length - 1 && m.role === "assistant"
              ? { ...m, content: assistantContent }
              : m
          ));
        } else {
          setMessages(prev => prev.slice(0, -1));
        }
      } else {
        toast.error(e.message || "Failed to get response");
        flushPacer();
        if (!assistantContent) {
          setMessages(prev => prev.slice(0, -1));
        }
      }
    } finally {
      clearInterval(thinkingInterval);
      stopPacer();
      setThinkingPhase(null);
      setIsStreaming(false);
      abortRef.current = null;
      // Clear paced buffer so next turn starts fresh
      targetStreamContentRef.current = "";
      visibleStreamLenRef.current = 0;
      setVisibleStreamContent("");
    }
  }, [input, messages, isStreaming, hasSermon, onInitialBuild, onConvertToDraft, getThinkingLabel, stopPacer, flushPacer, onAutoCollapse, onRequestSectionRefine, onRetoneWholeMessage, getRequestedSectionId, pendingAction]);

  // ── Parsing helpers ──
  const parseSermonBlocks = useCallback((raw: string): SermonBlock[] => {
    const blocks: SermonBlock[] = [];
    const regex = /<!-- SERMON_BLOCK section="([^"]+)" -->\s*([\s\S]*?)\s*<!-- \/SERMON_BLOCK -->/g;
    let match;
    while ((match = regex.exec(raw)) !== null) {
      const section = match[1].trim();
      const content = match[2].trim();
      if (content.length > 0) blocks.push({ section, content });
    }
    return blocks;
  }, []);

  /** Parse the hidden KB_APPLIED block written by the model:
   *  <!-- KB_APPLIED [ {title, applied}, ... ] KB_APPLIED -->
   *  Returns a map of lowercased entry title → applied sentence. */
  const parseKbApplied = useCallback((raw: string): Map<string, string> => {
    const out = new Map<string, string>();
    const m = /<!--\s*KB_APPLIED\s*([\s\S]*?)\s*KB_APPLIED\s*-->/i.exec(raw);
    if (!m) return out;
    try {
      const arr = JSON.parse(m[1].trim());
      if (Array.isArray(arr)) {
        for (const item of arr) {
          if (item && typeof item.title === "string" && typeof item.applied === "string") {
            out.set(item.title.trim().toLowerCase(), item.applied.trim());
          }
        }
      }
    } catch {
      // Model returned malformed JSON — silently ignore, header proof still shows.
    }
    return out;
  }, []);

  /** Parse the hidden PROMOTE_SUGGESTION block — surfaces the "Remember this going
   *  forward" action when the model thinks the user just gave a reusable preference. */
  const parsePromoteSuggestion = useCallback((raw: string): PromoteSuggestion | undefined => {
    const m = /<!--\s*PROMOTE_SUGGESTION\s*([\s\S]*?)\s*PROMOTE_SUGGESTION\s*-->/i.exec(raw);
    if (!m) return undefined;
    try {
      const obj = JSON.parse(m[1].trim());
      if (obj && obj.detected === true && typeof obj.summary === "string" && obj.summary.trim().length > 0) {
        const validKinds = ["knowledge_base", "voice_preference", "correction_memory"] as const;
        const kind = (validKinds as readonly string[]).includes(obj.kind) ? obj.kind : "knowledge_base";
        return {
          detected: true,
          kind: kind as PromoteSuggestion["kind"],
          label: typeof obj.label === "string" && obj.label.trim() ? obj.label.trim() : obj.summary.slice(0, 60),
          summary: obj.summary.trim(),
          section: typeof obj.section === "string" && obj.section !== "null" ? obj.section : null,
        };
      }
    } catch {
      // Malformed — silently skip; user can still type the rule manually.
    }
    return undefined;
  }, []);

  const stripSermonTags = useCallback((raw: string): string => {
    return raw
      .replace(/<!-- SERMON_BLOCK section="[^"]*" -->\s*/g, "")
      .replace(/\s*<!-- \/SERMON_BLOCK -->/g, "")
      .replace(/<!--\s*KB_APPLIED[\s\S]*?KB_APPLIED\s*-->/gi, "")
      .replace(/<!--\s*PROMOTE_SUGGESTION[\s\S]*?PROMOTE_SUGGESTION\s*-->/gi, "")
      .trim();
  }, []);

  const extractSermonContent = useCallback((raw: string): string => {
    const lines = raw.split("\n");
    const coachingPatterns = [
      /^(would you like|let me know|here'?s what i|i'?ve |i can |shall i|do you want|feel free|let's)/i,
      /^(this section|this version|i'?m |note:|tip:|coaching:|explanation:)/i,
      /^(okay|sure|great|alright|absolutely)[,.]?\s/i,
    ];
    const filtered = lines.filter(line => {
      const trimmed = line.trim();
      if (!trimmed) return true;
      return !coachingPatterns.some(p => p.test(trimmed));
    });
    let result = filtered.join("\n").trim();
    if (result.length < 20 && raw.trim().length > 20) result = raw.trim();
    return result;
  }, []);

  // ── Send-to-section handlers ──
  const handleSendBlock = useCallback((block: SermonBlock) => {
    if (!onSendToSection) return;
    onSendToSection(block.section, block.content);
    setFlashSection(block.section);
    setTimeout(() => setFlashSection(null), 2000);
    const label = SECTION_TARGETS.find(t => t.id === block.section)?.label || "draft";
    toast.success(`${label} updated`, { description: "Section replaced in draft" });
    if (onAutoCollapse) setTimeout(() => onAutoCollapse(), 800);
  }, [onSendToSection, onAutoCollapse]);

  const handleSendBlockToSection = useCallback((sectionId: string, block: SermonBlock) => {
    if (!onSendToSection) return;
    onSendToSection(sectionId, block.content);
    setFlashSection(sectionId);
    setTimeout(() => setFlashSection(null), 2000);
    const label = SECTION_TARGETS.find(t => t.id === sectionId)?.label || "draft";
    toast.success(`${label} updated`, { description: "Section replaced in draft" });
    setSendToTarget(null);
    setSelectedMsgIdx(null);
    if (onAutoCollapse) setTimeout(() => onAutoCollapse(), 800);
  }, [onSendToSection, onAutoCollapse]);

  const handleSendToSection = useCallback((sectionId: string) => {
    if (selectedMsgIdx === null || !onSendToSection) return;
    const msg = messages[selectedMsgIdx];
    if (!msg || msg.role !== "assistant") return;

    if (msg.sermonBlocks && msg.sermonBlocks.length > 0) {
      const matching = msg.sermonBlocks.find(b => b.section === sectionId);
      const content = matching ? matching.content : msg.sermonBlocks.map(b => b.content).join("\n\n");
      onSendToSection(sectionId, content);
    } else {
      const cleanContent = extractSermonContent(msg.content);
      onSendToSection(sectionId, cleanContent);
    }

    setSendToTarget(null);
    setSelectedMsgIdx(null);
    setFlashSection(sectionId);
    setTimeout(() => setFlashSection(null), 2000);
    const label = SECTION_TARGETS.find(t => t.id === sectionId)?.label || "draft";
    toast.success(`${label} updated`, { description: "Section replaced in draft" });
    if (onAutoCollapse) setTimeout(() => onAutoCollapse(), 800);
  }, [selectedMsgIdx, messages, onSendToSection, extractSermonContent, onAutoCollapse]);

  // Auto-resize textarea — collapses to a single line when empty
  const resizeTextarea = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (!input.trim()) {
      ta.style.height = "24px";
      ta.style.overflow = "hidden";
      return;
    }
    ta.style.height = "24px";
    const scrollH = ta.scrollHeight;
    ta.style.height = `${Math.min(Math.max(24, scrollH), 160)}px`;
    ta.style.overflow = scrollH > 160 ? "auto" : "hidden";
  }, [input]);

  useEffect(() => {
    resizeTextarea();
  }, [input, resizeTextarea]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      // Blur so the input collapses back to its compact bar after submit
      textareaRef.current?.blur();
      setIsFocused(false);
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
    if (onAutoCollapse) setTimeout(() => onAutoCollapse(), 800);
  }, [messages, onConvertToDraft, extractSermonContent, onAutoCollapse]);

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

  // ── Conversation reset controls ──
  // CLEAR: hide visible thread but keep the persisted record (lightweight reset).
  // NEW CONVERSATION: archive the current thread and start a fresh one tied to
  //   the same sermon — prior thread is preserved on the server, just out of view.
  // REFRESH: reload the persisted thread from storage (useful if it drifted out of sync).
  const clearChat = useCallback(() => {
    setMessages([]);
    // Persist the empty state so collapse/reopen reflects it
    coachSession.saveSession({
      conversation_history: [],
      title: sermon?.title ? `Message Assistant — ${sermon.title}` : "Message Assistant",
    });
    toast.success("Conversation cleared", { description: "Your draft and sermon were not affected." });
  }, [coachSession, sermon?.title]);

  const startNewConversation = useCallback(async () => {
    // Archive the current thread (preserves it server-side under archived status)
    await coachSession.archiveSession();
    setMessages([]);
    hasRestoredRef.current = null; // allow next save to create a fresh active session
    toast.success("New coaching thread started", {
      description: sermon?.title ? `Fresh thread for "${sermon.title}"` : "Your draft is preserved.",
    });
  }, [coachSession, sermon?.title]);

  const refreshConversation = useCallback(() => {
    // Force re-hydration from the persisted record
    hasRestoredRef.current = null;
    const history = coachSession.session?.conversation_history;
    if (Array.isArray(history)) {
      const hydrated = history.filter((m: any) =>
        m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
      ) as Message[];
      setMessages(hydrated);
      hasRestoredRef.current = workspaceKey;
      toast.success("Conversation refreshed");
    }
  }, [coachSession.session, workspaceKey]);

  // ── Render ──
  return (
    <div className="flex flex-col h-full rounded-2xl overflow-hidden border border-border/30 shadow-lg">
      {/* ── Header — dark bg ── */}
      <div className="flex items-center justify-between px-5 py-4 bg-primary text-primary-foreground">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="h-10 w-10 rounded-xl bg-accent/20 flex items-center justify-center">
              <Mic className="h-5 w-5 text-accent" />
            </div>
            {(isStreaming || isGenerating) && (
              <div className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-accent animate-pulse" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight">Message Assistant</h3>
            <p className="text-[11px] text-primary-foreground/60">
              {isStreaming
                ? thinkingPhase || "Responding…"
                : isRegenerating ? "Rebuilding…" : isGenerating ? "Building your message..." : hasSermon ? "Live session active" : "Ready to build"}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5">
          <p className="text-[11px] font-medium text-primary-foreground/80">
            {hasSermon ? "Let's Refine This Message" : "Let's Build Something"}
          </p>
          <p className="text-[9px] text-primary-foreground/50">
            Challenge, reshape, or deepen any part
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {messages.length >= 2 && onConvertToDraft && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleConvertToDraft}
              className="text-[11px] gap-1.5 text-accent hover:bg-accent/15 rounded-lg h-8"
            >
              <PenLine className="h-3 w-3" /> To Notes
            </Button>
          )}
          {messages.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-2 rounded-lg text-primary-foreground/60 hover:text-primary-foreground hover:bg-primary-foreground/10 transition-colors"
                  title="Conversation options"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={refreshConversation} className="gap-2 text-xs">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh conversation
                </DropdownMenuItem>
                <DropdownMenuItem onClick={startNewConversation} className="gap-2 text-xs">
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Start new conversation
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={clearChat}
                  className="gap-2 text-xs text-destructive focus:text-destructive"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Clear conversation
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Scripture context chip */}
      {hasSermon && sermon && (
        <div className="px-5 py-2 border-b border-border/10 bg-background">
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            {sermon.scriptureText && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent/10 text-accent font-medium">
                <BookOpen className="h-2.5 w-2.5" />
                {sermon.scriptureText.slice(0, 40)}{sermon.scriptureText.length > 40 ? "…" : ""}
              </span>
            )}
            {corrections.length > 0 && (
              <span className="px-2 py-1 rounded-lg bg-muted/30 font-medium">
                {corrections.length} input{corrections.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Messages Area — white/light bg ── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-4 min-h-0 bg-background">
        {messages.length === 0 && !isGenerating ? (
          /* ── Clean empty state — just open space ── */
          <div className="h-full flex items-center justify-center">
            <p className="text-sm text-muted-foreground/40 italic">Start typing to begin refining…</p>
          </div>
        ) : (
          /* ── Conversation ── */
          <div className="space-y-4">
            {messages.filter(m => m.role === "user" || m.role === "assistant").map((msg, i) => (
              <div
                key={i}
                className={cn(
                  "flex animate-in fade-in slide-in-from-bottom-2 duration-300",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div className={cn(
                  "max-w-[85%] rounded-2xl transition-all duration-200",
                  msg.role === "user"
                    ? "bg-accent text-accent-foreground px-4 py-3 shadow-sm"
                    : "bg-muted/20 border border-border/15 text-foreground px-4 py-3.5"
                )}>
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none text-[13px] leading-relaxed [&_p]:mb-2 [&_p:last-child]:mb-0 [&_strong]:text-foreground [&_li]:text-foreground/90 [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground">
                      {/* KB Proof of Retrieval — premium collapsible panel.
                          Shows entry title, excerpt, "how it shaped this", and relevance signal.
                          Honest "no entries matched" state when retrieval came up empty. */}
                      {msg.kbUsage && !isStreaming && (
                        <KbProofPanel
                          entries={msg.kbUsage.entries}
                          used={msg.kbUsage.used}
                        />
                      )}
                      <ReactMarkdown>
                        {stripSermonTags(
                          isStreaming && i === messages.length - 1
                            ? visibleStreamContent
                            : msg.content
                        )}
                      </ReactMarkdown>
                      {isStreaming && i === messages.length - 1 && (
                        <span className="inline-block w-[2px] h-[14px] bg-accent/70 animate-pulse ml-0.5 align-text-bottom" />
                      )}
                    </div>
                  ) : (
                    <p className="text-[13px] leading-relaxed">{msg.content}</p>
                  )}

                  {/* ── Tagged sermon blocks — smart send ── */}
                  {msg.role === "assistant" && msg.sermonBlocks && msg.sermonBlocks.length > 0 && !isStreaming && onSendToSection && (
                    <div className="mt-3 pt-2.5 border-t border-border/10 space-y-1.5">
                      <p className="text-[9px] text-accent/60 uppercase tracking-wider font-semibold">Ready to send</p>
                      {msg.sermonBlocks.map((block, bi) => {
                        const target = SECTION_TARGETS.find(t => t.id === block.section);
                        const draftSection = draftSections.find(s => s.id === block.section);
                        const hasExisting = draftSection?.content?.trim();
                        return (
                          <div key={bi} className="flex items-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleSendBlock(block)}
                              className="text-[10px] px-2.5 py-1 rounded-lg bg-accent/10 text-accent hover:bg-accent/20 transition-colors flex items-center gap-1 font-medium"
                            >
                              <ArrowRight className="h-3 w-3" />
                              {hasExisting ? "Replace" : "Send to"} {target && <target.Icon className="h-3 w-3 inline" />} {target?.label || block.section}
                            </button>
                            <button
                              onClick={() => { setSelectedMsgIdx(i); setSendToTarget(`block-${bi}`); }}
                              className="text-[9px] px-1.5 py-0.5 text-muted-foreground/60 hover:text-accent transition-colors"
                            >
                              other…
                            </button>
                            {selectedMsgIdx === i && sendToTarget === `block-${bi}` && (
                              <div className="flex flex-wrap gap-1 ml-1">
                                {SECTION_TARGETS.filter(t => t.id !== block.section).map(t => (
                                  <button
                                    key={t.id}
                                    onClick={() => handleSendBlockToSection(t.id, block)}
                                    className="text-[9px] px-2 py-0.5 rounded-md bg-muted/20 text-muted-foreground hover:bg-accent/10 hover:text-accent transition-colors"
                                  >
                                    <t.Icon className="h-3 w-3 inline" /> {t.label}
                                  </button>
                                ))}
                                 <button onClick={() => { setSendToTarget(null); setSelectedMsgIdx(null); }} className="text-[9px] px-1 text-muted-foreground">✕</button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* ── Fallback actions for untagged messages ── */}
                  {msg.role === "assistant" && (!msg.sermonBlocks || msg.sermonBlocks.length === 0) && onSendToSection && !isStreaming && (
                    <div className="mt-3 pt-2.5 border-t border-border/10">
                      {selectedMsgIdx === i && sendToTarget === "choosing" ? (
                        <div className="space-y-1.5">
                          <p className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">Send to section</p>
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
                                      : "bg-muted/15 text-muted-foreground hover:bg-accent/10 hover:text-accent"
                                  )}
                                >
                                  <t.Icon className="h-3 w-3 inline" /> {t.label}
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
                            <ChevronsUp className="h-3 w-3" /> Build From This
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Long-term promotion action — appears when the model detected
                      a reusable preference/correction in this turn. */}
                  {msg.role === "assistant" && msg.promote && !isStreaming && (
                    <PromotePanel
                      suggestion={msg.promote}
                      userMessage={msg.triggeringUserMessage || ""}
                      assistantMessage={stripSermonTags(msg.content)}
                      sermonId={sermonId}
                      sermonTitle={sermon?.title}
                    />
                  )}
                </div>
              </div>
            ))}

            {/* Thinking phase indicator */}
            {thinkingPhase && (
              <div className="flex justify-start animate-in fade-in duration-300">
                <div className="bg-muted/10 border border-border/10 rounded-2xl px-4 py-3 flex items-center gap-2.5">
                  <span className="inline-block w-[2px] h-[14px] bg-accent/60 animate-pulse" />
                  <span className="text-[12px] text-muted-foreground/70 italic transition-all duration-500">
                    {thinkingPhase}
                  </span>
                </div>
              </div>
            )}

            {/* Generating indicator */}
            {isGenerating && (
              <div className="flex justify-start animate-in fade-in duration-200">
                <div className="bg-accent/5 border border-accent/15 rounded-2xl px-4 py-3.5 flex items-center gap-3">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <div>
                    <span className="text-sm text-foreground font-medium">Building your message...</span>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Working through the burden, structure, and voice</p>
                  </div>
                </div>
              </div>
            )}

            {/* Regenerating indicator */}
            {isRegenerating && (
              <div className="flex justify-start animate-in fade-in duration-200">
                <div className="bg-accent/5 border border-accent/15 rounded-2xl px-4 py-3.5 flex items-center gap-3">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" />
                  <div>
                    <span className="text-sm text-foreground font-medium">
                      {regenProgressLabel || "Rebuilding with your input…"}
                    </span>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {regenProgressLabel
                        ? "Preserving structure and revelation — adjusting tone only"
                        : "Applying corrections and preserving your direction"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {pendingConfirmation && (
              <div className="mx-2 my-2 rounded-lg border border-accent/30 bg-accent/5 p-3">
                <p className="text-xs text-foreground/80 mb-2">Want me to proceed?</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleConfirmPending}
                    disabled={isStreaming}
                    className="h-7 px-3 text-xs"
                  >
                    Yes, proceed
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleCancelPending}
                    disabled={isStreaming}
                    className="h-7 px-3 text-xs"
                  >
                    No
                  </Button>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* ── Intent chips — explicit operation selector ── */}
      {hasSermon && (
        <div className="px-4 py-2 border-t border-border/10 bg-background/60 flex flex-wrap gap-1.5">
          {(
            [
              { type: "retone-whole", label: "Re-tone whole message" },
              { type: "retone-section", label: "Edit this section" },
              { type: "add-section", label: "Add to section" },
              { type: "weave-section", label: "Weave in text" },
            ] as const
          ).map(chip => {
            const isSelected = pendingAction?.type === chip.type;
            return (
              <button
                key={chip.type}
                onClick={() => {
                  if (isSelected) {
                    setPendingAction(null);
                  } else if (chip.type === "weave-section") {
                    setPendingAction({ type: "weave-section", sectionId: null });
                  } else {
                    setPendingAction({ type: chip.type });
                  }
                }}
                className={cn(
                  "text-[11px] px-3 py-1 rounded-full border font-medium transition-all",
                  isSelected
                    ? "bg-accent/20 text-accent border-accent/50 shadow-sm"
                    : "bg-muted/20 text-muted-foreground border-border/30 hover:bg-muted/40 hover:text-foreground"
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Section sub-picker for weave-in */}
      {pendingAction?.type === "weave-section" && pendingAction.sectionId === null && (
        <div className="px-4 py-2 bg-accent/5 border-t border-accent/10">
          <p className="text-[10px] text-accent/80 font-semibold mb-1.5 uppercase tracking-wide">Which section should this go in?</p>
          <div className="flex flex-wrap gap-1">
            {draftSections.filter(s => s.content?.trim()).map(s => (
              <button
                key={s.id}
                onClick={() => setPendingAction({ type: "weave-section", sectionId: s.id })}
                className="text-[10px] px-2.5 py-1 rounded-lg bg-muted/20 text-muted-foreground hover:bg-accent/15 hover:text-accent border border-border/20 transition-colors"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Quick Actions Bar ── */}
      {hasSermon && showQuickActions && (
        <div className="px-5 py-2.5 border-t border-accent/30 bg-primary">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_ACTIONS.map((action, i) => (
              <button
                key={i}
                onClick={() => handleQuickAction(action)}
                className="text-[11px] px-3 py-1.5 rounded-lg bg-primary-foreground/10 border border-accent/20 text-primary-foreground/70 hover:bg-accent/20 hover:text-accent hover:border-accent/40 transition-all"
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Lovable-Style Input Area ── */}
      {(() => {
        // Stay compact unless the user has actually typed something or is recording.
        // Focus alone shouldn't expand the input — it should only grow with content.
        const compact = !input.trim() && !micStream;
        const isListening = !!micStream;
        return (
          <div className={cn(
            "border-t border-border/20 bg-card/60 backdrop-blur-sm transition-all duration-300 ease-out",
            compact ? "px-3 py-2.5" : "px-4 py-3"
          )}>
            {hasSermon && !compact && !isListening && (
              <button
                onClick={() => setShowQuickActions(!showQuickActions)}
                className={cn(
                  "mb-2.5 text-[10px] font-semibold uppercase tracking-wider transition-colors",
                  showQuickActions ? "text-accent" : "text-muted-foreground/60 hover:text-foreground"
                )}
              >
                {showQuickActions ? "▾ Hide Quick Actions" : "▸ Quick Actions"}
              </button>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                textareaRef.current?.blur();
                setIsFocused(false);
                sendMessage();
              }}
              className={cn(
                "relative rounded-2xl border-2 bg-background transition-all duration-300",
                isListening
                  ? "border-accent shadow-[0_0_0_4px_hsl(var(--accent)/0.15)]"
                  : isFocused
                    ? "border-accent/70 shadow-[0_0_0_3px_hsl(var(--accent)/0.12)]"
                    : "border-border/40 hover:border-border/70"
              )}
            >
              {/* ── Main content area: textarea (always — recorder lives in the action row) ── */}
              <div className={cn(
                "relative px-4 transition-all duration-200",
                compact ? "pt-2 pb-1" : "pt-3 pb-2"
              )}>
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  onKeyDown={handleKeyDown}
                  disabled={isListening || (pendingAction?.type === "weave-section" && pendingAction.sectionId === null)}
                  placeholder={
                    isListening
                      ? "Recording…"
                      : pendingAction?.type === "retone-whole"
                        ? "Describe the audience or tone shift…"
                        : pendingAction?.type === "retone-section"
                          ? "Which section, and what to change?"
                          : pendingAction?.type === "add-section"
                            ? "What to add, and to which section?"
                            : pendingAction?.type === "weave-section" && pendingAction.sectionId
                              ? "Paste the text to weave in…"
                              : pendingAction?.type === "weave-section"
                                ? "Select a section above first…"
                                : hasSermon
                                  ? "Challenge, refine, or reshape…"
                                  : "What's on your heart? Speak or type your burden…"
                  }
                  rows={1}
                  className="w-full bg-transparent text-foreground border-0 outline-none resize-none text-sm placeholder:text-muted-foreground/50 leading-relaxed disabled:opacity-50"
                />
              </div>

              {/* ── Bottom action row: mic on left, stop/send on right ── */}
              <div className="flex items-center justify-between gap-2 px-2.5 pb-2">
                <div className="flex items-center gap-1 flex-1 min-w-0">
                  <MicButton
                    onTranscript={(text) => {
                      setInput(prev => prev ? prev + " " + text : text);
                    }}
                    onStream={setMicStream}
                    inlineRecorder={true}
                  />
                </div>

                {!isListening && (
                  <div className="flex items-center gap-1 shrink-0">
                    {isStreaming ? (
                      <button
                        type="button"
                        onClick={handleAbort}
                        className="h-8 w-8 rounded-full flex items-center justify-center bg-foreground text-background hover:bg-foreground/85 transition-colors"
                        title="Stop generating"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <>
                        {!hasSermon ? (
                          <Button
                            type="submit"
                            size="sm"
                            disabled={!input.trim() || isGenerating}
                            className="h-8 rounded-full px-4 text-[11px] bg-accent text-accent-foreground hover:bg-accent/90"
                          >
                            Generate
                          </Button>
                        ) : (
                          <button
                            type="submit"
                            disabled={!input.trim()}
                            className={cn(
                              "h-8 w-8 rounded-full flex items-center justify-center transition-all",
                              input.trim()
                                ? "bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm"
                                : "bg-muted/40 text-muted-foreground/40 cursor-not-allowed"
                            )}
                            title="Send message"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </form>
          </div>
        );
      })()}
    </div>
  );
}

