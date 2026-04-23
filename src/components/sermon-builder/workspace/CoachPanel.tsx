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

interface Props {
  sermon: GeneratedSermon | null;
  sermonId?: string | null;
  onRegenerateSection?: (section: string, corrections: string[]) => Promise<void>;
  onRegenerateSermon?: (corrections: string[]) => Promise<void>;
  isRegenerating?: boolean;
  onSendToSection?: (sectionId: string, content: string) => void;
  draftSections: DraftSection[];
  onInitialBuild?: (prompt: string) => void;
  onQuickInitialBuild?: (prompt: string) => void;
  isGenerating?: boolean;
  onConvertToDraft?: (sections: Partial<Record<string, string>>) => void;
  onRequestSectionRefine?: (sectionId: string, instruction: string) => void;
  /** Triggered when the assistant should auto-collapse back to its compact state. */
  onAutoCollapse?: () => void;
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

export default function CoachPanel({
  sermon, sermonId, onRegenerateSection, onRegenerateSermon,
  isRegenerating, onSendToSection, draftSections, onInitialBuild, isGenerating,
  onConvertToDraft, onRequestSectionRefine, onAutoCollapse, onQuickInitialBuild,
}: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [thinkingPhase, setThinkingPhase] = useState<string | null>(null);
  const [sendToTarget, setSendToTarget] = useState<string | null>(null);
  const [selectedMsgIdx, setSelectedMsgIdx] = useState<number | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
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
        ? `Coach — ${sermon.title}`
        : messages.length > 0 ? "Voice Coach Thread" : "Voice Coach",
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isRegenerating]);

  const corrections = useMemo(() =>
    messages.filter(m => m.role === "user").map(m => m.content),
    [messages]
  );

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

    // Start thinking phase
    const thinkingLabels = getThinkingLabel(msgText);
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
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to connect");
      }

      if (!resp.body) throw new Error("No response stream");

      // Read KB usage proof from response headers — rich x-kb-proof carries
      // per-entry {title, excerpt, relevance, similarity, tags}; we merge in the
      // model-supplied "applied" sentences (parsed from the streamed body) below.
      const kbProofEntries: KbProofEntry[] = (() => {
        const raw = resp.headers.get("x-kb-proof");
        if (!raw) return [];
        try {
          const json = atob(raw);
          // Decode UTF-8 from the base64-decoded byte string
          const bytes = Uint8Array.from(json, c => c.charCodeAt(0));
          const decoded = new TextDecoder().decode(bytes);
          const parsed = JSON.parse(decoded);
          return Array.isArray(parsed) ? (parsed as KbProofEntry[]) : [];
        } catch {
          // Fallback: legacy x-kb-titles header (no excerpt / relevance)
          const titlesRaw = resp.headers.get("x-kb-titles");
          if (!titlesRaw) return [];
          try {
            return decodeURIComponent(titlesRaw)
              .split(" | ")
              .filter(Boolean)
              .map(title => ({ title, excerpt: "" } as KbProofEntry));
          } catch {
            return [];
          }
        }
      })();
      const kbUsage: KbUsage = {
        used: resp.headers.get("x-kb-used") === "true",
        count: parseInt(resp.headers.get("x-kb-count") || "0", 10),
        entries: kbProofEntries,
      };

      // Clear thinking phase once first token arrives
      let firstToken = true;

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      const upsertAssistant = (chunk: string) => {
        if (firstToken) {
          clearInterval(thinkingInterval);
          setThinkingPhase(null);
          firstToken = false;
          // Insert the empty assistant message placeholder; pacer will fill it visually
          setMessages(prev => {
            const last = prev[prev.length - 1];
            if (last?.role === "assistant") return prev;
            return [...prev, { role: "assistant", content: "" }];
          });
          startPacer();
        }
        assistantContent += chunk;
        targetStreamContentRef.current = assistantContent;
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

      // Network stream finished — wait for the typewriter pacer to catch up before committing
      await waitForPacer();
      stopPacer();

      if (assistantContent) {
        const blocks = parseSermonBlocks(assistantContent);
        // Merge model-supplied "applied" sentences into the header proof entries.
        const appliedMap = parseKbApplied(assistantContent);
        const mergedKbUsage: KbUsage = {
          ...kbUsage,
          entries: kbUsage.entries.map(e => {
            const key = (e.title || "").trim().toLowerCase();
            const applied = appliedMap.get(key);
            return applied ? { ...e, applied } : e;
          }),
        };
        // Detect long-term promotion suggestion emitted by the model.
        const promote = parsePromoteSuggestion(assistantContent);
        setMessages(prev => prev.map((m, i) =>
          i === prev.length - 1 && m.role === "assistant"
            ? {
                ...m,
                content: assistantContent,
                kbUsage: mergedKbUsage,
                triggeringUserMessage: msgText,
                ...(blocks.length > 0 ? { sermonBlocks: blocks } : {}),
                ...(promote ? { promote } : {}),
              }
            : m
        ));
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

      // Auto-collapse after the response has had time to be read (~1.8s)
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
  }, [input, messages, sermon, sermonId, isStreaming, hasSermon, onInitialBuild, onConvertToDraft, getThinkingLabel, startPacer, stopPacer, flushPacer, waitForPacer, onAutoCollapse]);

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
      title: sermon?.title ? `Coach — ${sermon.title}` : "Voice Coach",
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
            <h3 className="text-sm font-bold tracking-tight">Voice Assistant</h3>
            <p className="text-[11px] text-primary-foreground/60">
              {isStreaming
                ? thinkingPhase || "Responding…"
                : isRegenerating ? "Rebuilding…" : isGenerating ? "Preparing your message…" : hasSermon ? "Live session active" : "Ready to build"}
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
                    <span className="text-sm text-foreground font-medium">Preparing your message…</span>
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
                    <span className="text-sm text-foreground font-medium">Rebuilding with your input…</span>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Applying corrections and preserving your direction</p>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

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
                  disabled={isListening}
                  placeholder={
                    isListening
                      ? "Recording…"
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
                        {!hasSermon && onQuickInitialBuild && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!input.trim() || isGenerating}
                            onClick={() => onQuickInitialBuild(input.trim())}
                            className="h-8 rounded-full px-3 text-[11px] gap-1.5 border-accent/30 text-accent hover:bg-accent/10"
                          >
                            {isGenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />}
                            Quick Generate (Beta)
                          </Button>
                        )}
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

