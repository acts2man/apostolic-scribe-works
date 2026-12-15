import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { ArrowRight, Mic, Loader2, PenLine, BookOpen, HandHeart, MessageSquare, Zap, MoreHorizontal, RefreshCw, MessageSquarePlus, Eraser, Undo2, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import MicButton from "@/components/ui/MicButton";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import type { GeneratedSermon } from "@/hooks/useSermonGeneration";
import type { DraftSection } from "./DraftCanvas";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import BuilderSheet from "../BuilderSheet";
import { BurdenCard } from "../BuilderParts";

interface Message {
  role: "user" | "assistant";
  content: string;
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
  /** Start a first build from a burden. The start screen also passes the scripture it was given. */
  onInitialBuild?: (prompt: string, scripture?: string) => void;
  isGenerating?: boolean;
  onConvertToDraft?: (sections: Partial<Record<string, string>>) => void;
  /** Legacy refine props (simple-generate). No longer driven by CoachPanel now that
   *  the assistant edits via sermon-chat's precise path, but kept for compatibility. */
  onRequestSectionRefine?: (sectionId: string, instruction: string, editType?: "retone" | "add" | "weave", textToWeave?: string) => Promise<void> | void;
  onRetoneWholeMessage?: (instruction: string) => Promise<void> | void;
  /** Apply a precise edit returned by sermon-chat: replace one section's content. */
  onApplyEdit?: (sectionId: string, newContent: string) => void;
  /** Snapshot the current sermon state before a turn's edits so a single undo reverts
   *  the whole turn. Called once with the number of edits about to apply. */
  onSnapshotForUndo?: (editCount: number) => void;
  /** Restore the most recent snapshot. Returns how many edits it reverted (0 if none). */
  onUndo?: () => number;
  /** Whether an undo is available (drives the Undo control). */
  canUndo?: boolean;
  /** Triggered when the assistant should auto-collapse back to its compact state. */
  onAutoCollapse?: () => void;
  /** When this object reference changes (new key), the panel auto-sends the text as an assistant prompt. */
  pendingAutoPrompt?: { text: string; key: number } | null;
  /**
   * How the assistant is drawn. "panel" is the conversation beside (or over) the
   * draft. "start" is the burden card on the start screen: the same component, so
   * the burden a message was built from is the first line of its conversation.
   */
  variant?: "panel" | "start";
  /** Start screen: a scripture to begin with (the `?scripture=` hand-off). */
  initialScripture?: string;
  /** Start screen: a build was refused because the period's limit is used up. */
  limitHit?: boolean;
  /** Credits a new draft uses at the current settings, shown on Generate. */
  creditCost?: number;
  /** Change this number to open the quick actions (the phone's "Quick actions" button). */
  quickSignal?: number;
  /** Change this number to put the caret in the ask box. */
  focusSignal?: number;
}

import { SECTION_TARGET_CONFIG } from "@/components/icons/SectionIcons";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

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

// Bounded edit-memory window sent back to the assistant each turn.
const EDIT_LOG_LIMIT = 20;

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
  onConvertToDraft, onApplyEdit, onSnapshotForUndo, onUndo, canUndo, onAutoCollapse, pendingAutoPrompt,
  variant = "panel", initialScripture, limitHit = false, creditCost, quickSignal, focusSignal,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [thinkingPhase, setThinkingPhase] = useState<string | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  // Start screen only: the scripture typed beside the burden.
  const [scripture, setScripture] = useState(initialScripture ?? "");
  // The assistant's edit memory for THIS session: {section_id, section_label,
  // instruction, before, after}. Sent to sermon-chat each turn so it can answer
  // "did you change X?" from the record instead of guessing. In-memory only.
  const [editRecords, setEditRecords] = useState<Array<{ section_id: string; section_label: string; instruction: string; before: string; after: string }>>([]);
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

  // ── Bug B root fix: migrate the unbound thread onto the sermon-bound key ──
  // A brand-new message has no sermon id, so the burden + conversation persist
  // under "voice_coach:unbound". The moment the sermon gets a real id (first
  // Save, or the pre-open save when Preach opens) the workspaceKey flips to
  // "voice_coach:<id>". Without migration that new key points at an empty row and
  // the thread is lost. Now that Preach is an overlay the panel stays mounted, so
  // we can migrate in place: rename the ephemeral unbound row to the bound key so
  // the thread follows the sermon and reads back correctly on any later remount.
  //
  // In-memory `messages` are authoritative: we preemptively mark the bound key as
  // already-restored (so the restore effect below can't hydrate an empty bound row
  // over the live thread) and never clear messages here, so a failed DB rename can
  // never blank the visible panel.
  const prevSermonIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const prev = prevSermonIdRef.current;
    prevSermonIdRef.current = sermonId ?? null;
    // [DIAG] temporary — cold-load tracing; remove once the bug is found.
    console.log("[DIAG] CoachPanel migration effect", {
      prevSermonId: prev === undefined ? "(baseline)" : prev,
      sermonId: sermonId ?? null,
      messagesLen: messages.length,
    });
    if (prev === undefined) { console.log("[DIAG] CoachPanel migration: fired=false reason=first-mount-baseline"); return; }
    if (prev || !sermonId) { console.log("[DIAG] CoachPanel migration: fired=false reason=not-null->id-transition"); return; }
    // Only migrate when there is a live in-memory thread to carry across. A cold
    // page load also transitions null → id (the id resolves asynchronously after
    // mount), but there's no unbound conversation to preserve there — firing the
    // rename would clobber the scratch row, and setting the guard below would block
    // the legitimate load of the bound thread, leaving the panel blank until a
    // remount. So bail unless the user has actually built up an unbound thread.
    if (messages.length === 0) { console.log("[DIAG] CoachPanel migration: fired=false reason=empty-messages (cold load)"); return; }
    const boundKey = `voice_coach:${sermonId}`;
    console.log("[DIAG] CoachPanel migration: fired=true", { fromKey: "voice_coach:unbound", toKey: boundKey, messagesLen: messages.length });
    hasRestoredRef.current = boundKey;   // guard the restore effect against a wipe
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const uid = session?.user?.id;
        if (!uid) return;
        // Rename the active unbound row(s) → bound key. The hook keeps writing to
        // the same row id (now bound) on its debounced saves; if no unbound row
        // exists yet, this no-ops and the hook's create path writes the in-memory
        // thread under the bound key instead.
        const { data, error } = await supabase
          .from("workspace_sessions" as any)
          .update({ workspace_key: boundKey, last_active_at: new Date().toISOString() })
          .eq("user_id", uid)
          .eq("workspace_key", "voice_coach:unbound")
          .eq("status", "active")
          .select("id");
        // [DIAG] temporary — how many unbound rows were renamed to the bound key.
        console.log("[DIAG] CoachPanel migration result", { toKey: boundKey, rowsMigrated: Array.isArray(data) ? data.length : 0, error: error?.message ?? null });
        // A real error is worth surfacing (it means the thread did not migrate and
        // may orphan under the unbound key). Zero rows is NOT an error here — the
        // comment above notes the hook's create path writes under the bound key when
        // no unbound row exists — so we deliberately don't flag row count.
        if (error) console.error("[CoachPanel] unbound→bound migration failed:", error.message);
      } catch (e) {
        // Best-effort — the in-memory thread stays visible regardless — but log it.
        console.error("[CoachPanel] unbound→bound migration threw:", e instanceof Error ? e.message : String(e));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sermonId, messages.length]);

  // Restore messages when the persisted session loads (or when the active sermon changes).
  //
  // Reload-shows-empty fix: on a cold load the sermon id resolves asynchronously,
  // so this panel first mounts under "voice_coach:unbound" and only later flips to
  // "voice_coach:<id>". The workspace hook does NOT reset its `session` (or re-raise
  // isLoading) when the key changes in place, so for a moment `coachSession.session`
  // still describes the OLD key. Restoring from that stale/empty session and then
  // marking the key restored is exactly what left the panel blank until a remount
  // (tab switch). Two guards fix it:
  //   1. Only act once the loaded session actually corresponds to the current key
  //      (a null session means a fresh mount with no row yet — allowed).
  //   2. Never blank an on-screen conversation: an empty load only sets [] when
  //      nothing is in memory; if a thread is already visible, keep it (in-memory
  //      stays authoritative) and don't mark restored, so a later load that does
  //      carry history can still hydrate.
  useEffect(() => {
    // [DIAG] temporary — cold-load tracing; remove once the bug is found.
    const diag = (branch: string) => console.log("[DIAG] CoachPanel restore", {
      branch,
      workspaceKey,
      sermonId: sermonId ?? null,
      isLoading: coachSession.isLoading,
      sessionKey: coachSession.session?.workspace_key ?? null,
      hasRestored: hasRestoredRef.current,
      messagesLen: messages.length,
    });
    if (coachSession.isLoading) { diag("skip:isLoading"); return; }
    const sess = coachSession.session;
    if (sess && sess.workspace_key !== workspaceKey) { diag("skip:stale-session-wait"); return; }
    if (hasRestoredRef.current === workspaceKey) { diag("skip:already-restored"); return; }

    const history = sess?.conversation_history;
    if (Array.isArray(history) && history.length > 0) {
      diag("hydrate");
      // Hydrate prior thread (skip placeholder/in-flight assistant messages)
      const hydrated = history.filter((m: any) =>
        m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
      ) as Message[];
      hasRestoredRef.current = workspaceKey;
      setMessages(hydrated);
      // Edit memory is per-session and not persisted; start fresh for a restored
      // thread (the sermon content itself is already current).
      setEditRecords([]);
    } else if (messages.length === 0) {
      // Empty load and nothing on screen. Belt-and-suspenders: only lock a
      // NON-unbound key as restored-empty once a row for THAT key has actually
      // loaded (sess matches the key). A null session on a bound key means its row
      // may still be loading (the sermon id just resolved), so don't mark it
      // restored yet — wait for the load rather than locking in empty. The unbound
      // scratch key has no row by design, so an empty result there is final.
      const loadCompletedForThisKey = !!sess && sess.workspace_key === workspaceKey;
      if (workspaceKey === "voice_coach:unbound" || loadCompletedForThisKey) {
        diag("set-empty");
        hasRestoredRef.current = workspaceKey;
        setMessages([]);
      } else {
        diag("wait:bound-row-not-loaded");
      }
    } else {
      diag("keep:conversation-visible");
    }
    // Empty load but a conversation is already visible → keep it; do not blank and
    // do not mark restored, so a later load carrying history can still hydrate.
  }, [workspaceKey, coachSession.isLoading, coachSession.session, messages.length]);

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
    // "nearest" moves the thread (or the sheet it sits in on a phone), not the page.
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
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

  // ── sermon-chat call ──
  // Sends the running conversation + FULL sermon context + the running edit log to
  // the conversational editor. sermon-chat performs any precise edits itself and
  // returns { text, edits[], clarification, undo }. Each edit carries newContent
  // (to apply) plus a trimmed before/after (for the assistant's edit memory).
  const callSermonChat = useCallback(async (
    convoMessages: Array<{ role: "user" | "assistant"; content: string }>,
  ): Promise<{
    text: string;
    edits: Array<{ section_id: string; section_label: string; instruction: string; before: string; after: string; newContent: string }>;
    clarification: string | null;
    undo: boolean;
  }> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) throw new Error("Not authenticated");

    const sermonContext = {
      scripture: sermon?.scriptureText ?? "",
      sections: draftSections
        .filter(s => s.content?.trim())
        .map(s => ({ id: s.id, label: s.label, content: s.content })),
    };

    // The explicit Authorization header is dropped: the wrapper sets the same
    // bearer itself. session is still needed for userId above.
    const { data, error } = await invokeEdgeFunction<any>(
      "sermon-chat",
      {
        userId: session.user.id,
        messages: convoMessages,
        sermonContext,
        editRecords, // the assistant's memory of what it has already changed
      },
      TIMEOUT.INTERACTIVE,
    );
    if (error) throw error;
    if (!data?.success) throw new Error(data?.error || "Chat failed");
    return {
      text: data.text || "",
      edits: Array.isArray(data.edits) ? data.edits : [],
      clarification: data.clarification ?? null,
      undo: !!data.undo,
    };
  }, [sermon?.scriptureText, draftSections, editRecords]);

  // ── Conversational editing turn ──
  const sendMessage = useCallback(async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isStreaming) return;

    const lowerMsg = msgText.toLowerCase();
    if (onConvertToDraft && messages.length >= 2 && (
      (lowerMsg.includes("convert") && lowerMsg.includes("notes")) ||
      lowerMsg.includes("to notes") ||
      lowerMsg.includes("organize this into") ||
      lowerMsg.includes("build outline from")
    )) {
      handleConvertToDraft();
      return;
    }

    // First message with no sermon yet → kick off the initial build.
    if (!hasSermon && onInitialBuild && messages.length === 0) {
      onInitialBuild(msgText);
      setMessages([{ role: "user", content: msgText }]);
      setInput("");
      return;
    }

    const userMsg: Message = { role: "user", content: msgText };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsStreaming(true);

    const thinkingLabels = getThinkingLabel(msgText);
    setThinkingPhase(thinkingLabels[0]);
    let thinkingIdx = 0;
    const thinkingInterval = setInterval(() => {
      thinkingIdx++;
      if (thinkingIdx < thinkingLabels.length) setThinkingPhase(thinkingLabels[thinkingIdx]);
    }, 2200);

    try {
      const convo = updatedMessages.map(m => ({ role: m.role, content: m.content }));
      const { text: replyText, edits, clarification, undo } = await callSermonChat(convo);

      // "Undo that" honored by the assistant.
      if (undo && onUndo) {
        const revertedCount = onUndo();
        if (revertedCount > 0) {
          setEditRecords(prev => prev.slice(0, Math.max(0, prev.length - revertedCount)));
        }
      }

      // Apply each precise edit in order. Snapshot ONCE before the batch so a single
      // undo reverts the whole turn; record before/after for the assistant's memory.
      if (edits.length && onApplyEdit) {
        onSnapshotForUndo?.(edits.length);
        for (const e of edits) {
          if (!e.newContent) continue;
          onApplyEdit(e.section_id, e.newContent);
        }
        setEditRecords(prev => {
          const next = [
            ...prev,
            ...edits.map(e => ({
              section_id: e.section_id,
              section_label: e.section_label,
              instruction: e.instruction,
              before: e.before,
              after: e.after,
            })),
          ];
          return next.slice(-EDIT_LOG_LIMIT);
        });
      }

      // Compose the assistant's reply: its own line first; else a natural summary
      // of what was applied; else the clarifying question.
      let reply = (replyText || "").trim();
      if (!reply && clarification) reply = clarification;
      if (!reply && edits.length) {
        const labels = Array.from(new Set(edits.map(e => e.section_label)));
        reply = `Done — updated ${labels.join(" and ")}.`;
      }
      if (!reply && undo) reply = "Put it back.";
      if (!reply) reply = "What would you like to change?";
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);

      if (edits.length && onAutoCollapse) setTimeout(() => onAutoCollapse(), 1800);
    } catch (e: any) {
      toast.error(displayError(e, "Failed to get response"));
      // Roll back the optimistic user message so the thread isn't left dangling.
      setMessages(prev => (prev.length && prev[prev.length - 1].role === "user" ? prev.slice(0, -1) : prev));
    } finally {
      clearInterval(thinkingInterval);
      setThinkingPhase(null);
      setIsStreaming(false);
    }
    // handleConvertToDraft is defined below and is only *called* at runtime (never
    // read during this useCallback's dependency evaluation), so it is intentionally
    // omitted from deps to avoid a temporal-dead-zone reference.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, isStreaming, messages, hasSermon, onInitialBuild, onConvertToDraft, callSermonChat, getThinkingLabel, onApplyEdit, onUndo, onSnapshotForUndo, onAutoCollapse]);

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

  // Auto-resize textarea — collapses to a single line when empty
  const resizeTextarea = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    // The burden card is roomier than the ask box: it keeps its own four-line
    // height and only grows once the burden runs past it.
    if (variant === "start") {
      ta.style.height = "";
      const natural = ta.offsetHeight;
      const scrollH = ta.scrollHeight;
      if (scrollH > natural) ta.style.height = `${Math.min(scrollH, 320)}px`;
      ta.style.overflow = scrollH > 320 ? "auto" : "hidden";
      return;
    }
    const max = 160;
    if (!input.trim()) {
      ta.style.height = "24px";
      ta.style.overflow = "hidden";
      return;
    }
    ta.style.height = "24px";
    const scrollH = ta.scrollHeight;
    ta.style.height = `${Math.min(Math.max(24, scrollH), max)}px`;
    ta.style.overflow = scrollH > max ? "auto" : "hidden";
  }, [input, variant]);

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
    setEditRecords([]);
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
    setEditRecords([]);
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

  // ── Start screen: the burden card ──
  // A build always starts from here, whatever the thread holds, and the burden
  // stays in the box until the message arrives — so a refused or failed build
  // leaves it where it was typed.
  const pendingBurdenRef = useRef<string | null>(null);
  const startBuild = useCallback(() => {
    const text = input.trim();
    if (!text) {
      toast.error("Add your burden first");
      textareaRef.current?.focus();
      return;
    }
    if (isGenerating || !onInitialBuild) return;
    pendingBurdenRef.current = text;
    onInitialBuild(text, scripture.trim());
  }, [input, scripture, isGenerating, onInitialBuild]);

  // Once the build is under way, the burden becomes the first line of a fresh thread.
  useEffect(() => {
    if (!isGenerating || pendingBurdenRef.current === null) return;
    const text = pendingBurdenRef.current;
    pendingBurdenRef.current = null;
    setMessages([{ role: "user", content: text }]);
    setEditRecords([]);
  }, [isGenerating]);

  // Moving between the start screen and the workspace hands the text box over clean.
  const prevVariantRef = useRef(variant);
  useEffect(() => {
    const prev = prevVariantRef.current;
    prevVariantRef.current = variant;
    if (prev === variant) return;
    setInput("");
    if (variant === "start") setScripture(initialScripture ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  // Signals from outside the panel (the phone's ask row, the dock).
  const quickSignalRef = useRef(quickSignal);
  useEffect(() => {
    if (quickSignal === quickSignalRef.current) return;
    quickSignalRef.current = quickSignal;
    setShowQuickActions(true);
  }, [quickSignal]);
  const focusSignalRef = useRef(focusSignal);
  useEffect(() => {
    if (focusSignal === focusSignalRef.current) return;
    focusSignalRef.current = focusSignal;
    setTimeout(() => textareaRef.current?.focus(), 60);
  }, [focusSignal]);

  const isListening = !!micStream;
  const mic = (
    <MicButton
      className={variant === "start" ? "mx-mic mos-builder-mic" : "mx-m mos-builder-mic"}
      onTranscript={(text) => {
        setInput(prev => prev ? prev + " " + text : text);
      }}
      onStream={setMicStream}
      inlineRecorder={true}
    />
  );

  // ── Render ──
  if (variant === "start") {
    return (
      <BurdenCard
        burden={input}
        onBurdenChange={setInput}
        scripture={scripture}
        onScriptureChange={setScripture}
        onSubmit={startBuild}
        mic={mic}
        listening={isListening}
        limitHit={limitHit}
        creditCost={creditCost}
        busy={!!isGenerating}
        burdenRef={textareaRef}
        onBurdenKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            startBuild();
          }
        }}
      />
    );
  }

  const statusLine = isStreaming
    ? thinkingPhase || "Responding…"
    : isRegenerating ? "Rebuilding…" : isGenerating ? "Building your message..." : hasSermon ? "Live session active" : "Ready to build";
  const thread = messages.filter(m => m.role === "user" || m.role === "assistant");

  return (
    <div className="mx-study-in mx-bassist">
      {/* ── Header ── */}
      <div className="mx-study-head">
        <span className={cn("mx-mark", (isStreaming || isGenerating) && "mos-builder-live")}><Mic /></span>
        <div>
          <strong>Message Assistant</strong>
          <small aria-live="polite">{statusLine}</small>
        </div>
        {messages.length >= 2 && onConvertToDraft && (
          <button type="button" className="mx-tbtn" onClick={handleConvertToDraft}>
            <PenLine /> To Notes
          </button>
        )}
        {messages.length > 0 && (
          <button type="button" className="mx-bs-btn" onClick={() => setChatMenuOpen(true)} aria-label="Conversation options" title="Conversation options">
            <MoreHorizontal />
          </button>
        )}
      </div>

      {/* Scripture context */}
      {hasSermon && sermon && (
        <div className="mx-bctx">
          {sermon.scriptureText && (
            <span className="mx-tagp">
              <BookOpen /> {sermon.scriptureText.slice(0, 40)}{sermon.scriptureText.length > 40 ? "…" : ""}
            </span>
          )}
          {corrections.length > 0 && (
            <span className="mx-tagp mx-q">{corrections.length} input{corrections.length > 1 ? "s" : ""}</span>
          )}
        </div>
      )}

      {/* ── Conversation ── */}
      {thread.length === 0 && !isGenerating && !isRegenerating && !thinkingPhase ? (
        <div className="mx-empty-s">Start typing to begin refining…</div>
      ) : (
        <div className="mx-thread" ref={scrollRef}>
          {thread.map((msg, i) => (
            <div key={i} className={cn("mx-bub", msg.role === "user" && "mx-me")}>
              {msg.role === "assistant" ? (
                <>
                  <ReactMarkdown>
                    {isStreaming && i === messages.length - 1
                      ? visibleStreamContent
                      : msg.content}
                  </ReactMarkdown>
                  {isStreaming && i === messages.length - 1 && <span className="mx-caret" />}
                </>
              ) : (
                msg.content
              )}
            </div>
          ))}

          {/* Thinking phase indicator */}
          {thinkingPhase && (
            <div className="mx-bub mos-builder-busy">
              <span className="mx-caret" />
              <em>{thinkingPhase}</em>
            </div>
          )}

          {/* Generating indicator */}
          {isGenerating && (
            <div className="mx-bub mos-builder-busy">
              <Loader2 className="mos-builder-spin" />
              <div>
                <strong>Building your message...</strong>
                <small>Working through the burden, structure, and voice</small>
              </div>
            </div>
          )}

          {/* Regenerating indicator */}
          {isRegenerating && (
            <div className="mx-bub mos-builder-busy">
              <Loader2 className="mos-builder-spin" />
              <div>
                <strong>{regenProgressLabel || "Rebuilding with your input…"}</strong>
                <small>
                  {regenProgressLabel
                    ? "Preserving structure and revelation — adjusting tone only"
                    : "Applying corrections and preserving your direction"}
                </small>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      {/* ── Undo control — edits apply without a confirm gate, so undo is here ── */}
      {hasSermon && canUndo && onUndo && !isStreaming && (
        <div className="mx-bundo">
          <span>Applied an edit you didn’t want?</span>
          <button
            type="button"
            onClick={() => {
              const reverted = onUndo();
              if (reverted > 0) {
                setEditRecords(prev => prev.slice(0, Math.max(0, prev.length - reverted)));
                toast.success("Reverted the last edit");
              } else {
                toast.info("Nothing to undo");
              }
            }}
          >
            <Undo2 strokeWidth={2} /> Undo last edit
          </button>
        </div>
      )}

      {/* ── Quick actions ── */}
      {hasSermon && (
        <div className="mx-bquick">
          <button type="button" aria-expanded={showQuickActions} onClick={() => setShowQuickActions(!showQuickActions)}>
            <ChevronRight strokeWidth={2.4} /> Quick actions
          </button>
          {showQuickActions && (
            <div className="mx-chips">
              {QUICK_ACTIONS.map((action) => (
                <button key={action.label} type="button" className="mx-chip mx-sm" onClick={() => handleQuickAction(action)}>
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Ask box: mic, the message, send ── */}
      <form
        className={cn("mx-bask", isListening && "mos-builder-listening")}
        onSubmit={(e) => {
          e.preventDefault();
          textareaRef.current?.blur();
          setIsFocused(false);
          sendMessage();
        }}
      >
        {mic}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={handleKeyDown}
          disabled={isListening}
          placeholder={
            isListening
              ? "Recording…"
              : hasSermon
                ? "Ask, refine, or reshape — in your own words…"
                : "What's on your heart? Speak or type your burden…"
          }
          rows={1}
          aria-label="Message the assistant"
        />
        {!isListening && (
          isStreaming ? (
            <span className="mx-s mos-builder-wait" title="Working…" role="status" aria-label="Working">
              <Loader2 className="mos-builder-spin" />
            </span>
          ) : !hasSermon ? (
            <button type="submit" className="mx-s mos-builder-gen" disabled={!input.trim() || isGenerating}>
              Generate
            </button>
          ) : (
            <button type="submit" className="mx-s" disabled={!input.trim()} aria-label="Send message" title="Send message">
              <ArrowRight strokeWidth={2} />
            </button>
          )
        )}
      </form>

      {/* ── Conversation options ── */}
      <BuilderSheet open={chatMenuOpen} onClose={() => setChatMenuOpen(false)} label="Conversation options" eyebrow="Message Assistant" title="This conversation">
        <div className="mos-builder-opts">
          <button type="button" className="mx-mi" onClick={() => { setChatMenuOpen(false); refreshConversation(); }}>
            <RefreshCw />Refresh conversation
          </button>
          <button type="button" className="mx-mi" onClick={() => { setChatMenuOpen(false); void startNewConversation(); }}>
            <MessageSquarePlus />Start new conversation
          </button>
          <button type="button" className="mx-mi mx-danger" onClick={() => { setChatMenuOpen(false); clearChat(); }}>
            <Eraser />Clear conversation<small>Your draft is not affected</small>
          </button>
        </div>
      </BuilderSheet>
    </div>
  );
}
