import { useState, useCallback, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useWorkspaceSession } from "@/hooks/useWorkspaceSession";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export interface StudioMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  profileUpdated?: boolean;
  updateNotes?: string | null;
  classification?: { intents: string[]; focus_dimensions: string[]; test_section: string | null };
  trace?: { context_sources_used?: string[]; traits_applied?: string[]; response_type?: string; confidence_level?: string } | null;
}

export interface StudioSummary {
  has_profile: boolean;
  confidence_stage: string;
  overall_confidence: number;
  total_uploads: number;
  total_corrections: number;
  total_preferences: number;
  has_gap_profile: boolean;
  development_mode: string;
  uncertainties: string[];
}

export interface SessionState {
  refinement_focus: string | null;
  accepted_this_session: string[];
  rejected_this_session: string[];
  unresolved_uncertainties: string[];
  correction_count: number;
  confirmation_count: number;
}

const MATURITY_LABELS: Record<string, { label: string; color: string }> = {
  none: { label: "No Profile Yet", color: "text-muted-foreground" },
  insufficient_evidence: { label: "Early Voice Profile", color: "text-muted-foreground" },
  early_pattern: { label: "Developing Voice Profile", color: "text-yellow-500" },
  emerging: { label: "Emerging Voice Profile", color: "text-amber-500" },
  moderate: { label: "Strong Voice Profile", color: "text-blue-500" },
  strong: { label: "Highly Refined Profile", color: "text-green-500" },
  deeply_verified: { label: "Deeply Verified Profile", color: "text-emerald-400" },
};

export function getMaturityLabel(stage: string) {
  return MATURITY_LABELS[stage] || MATURITY_LABELS.none;
}

const initialSession: SessionState = {
  refinement_focus: null,
  accepted_this_session: [],
  rejected_this_session: [],
  unresolved_uncertainties: [],
  correction_count: 0,
  confirmation_count: 0,
};

export function useVoiceStudio() {
  const [messages, setMessages] = useState<StudioMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState<StudioSummary | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [sessionState, setSessionState] = useState<SessionState>({ ...initialSession });
  const msgIdCounter = useRef(0);
  const hasRestoredRef = useRef(false);

  const workspace = useWorkspaceSession({
    sessionType: "voice_studio",
    workspaceKey: "voice_studio_main",
    debounceMs: 1500,
  });

  // Restore from persisted session on first load
  useEffect(() => {
    if (hasRestoredRef.current || workspace.isLoading || !workspace.isRestored || !workspace.session) return;
    hasRestoredRef.current = true;

    const s = workspace.session;
    if (s.conversation_history && Array.isArray(s.conversation_history) && s.conversation_history.length > 0) {
      setMessages(s.conversation_history.map((m: any) => ({
        ...m,
        timestamp: new Date(m.timestamp),
      })));
    }
    if (s.active_payload && typeof s.active_payload === "object") {
      const payload = s.active_payload as Record<string, any>;
      if (payload.sessionState) {
        setSessionState(payload.sessionState);
      }
    }
  }, [workspace.isLoading, workspace.isRestored, workspace.session]);

  const nextId = () => `msg-${Date.now()}-${msgIdCounter.current++}`;

  // Auto-save helper
  const persistSession = useCallback((msgs: StudioMessage[], state: SessionState) => {
    workspace.saveSession({
      conversation_history: msgs.map(m => ({ ...m, timestamp: m.timestamp.toISOString() })),
      active_payload: { sessionState: state },
      title: msgs.length > 0 ? `Voice Studio — ${msgs.length} messages` : "Voice Studio",
    });
  }, [workspace.saveSession]);

  const loadSummary = useCallback(async () => {
    setIsSummaryLoading(true);
    try {
      const { data, error } = await invokeEdgeFunction("voice-studio", { action: "get_summary" }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      if (data?.ok) setSummary(data as StudioSummary);
    } catch (e) {
      console.error("Failed to load studio summary:", e);
    } finally {
      setIsSummaryLoading(false);
    }
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMsg: StudioMessage = {
      id: nextId(),
      role: "user",
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const history = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const { data, error } = await invokeEdgeFunction("voice-studio", {
          action: "chat",
          messages: [{ role: "user", content: content.trim() }],
          conversationHistory: history,
          sessionState,
        }, TIMEOUT.ANALYSIS);

      if (error) throw error;
      if (!data?.ok) throw new Error(data?.error || "Failed to get response");

      const assistantMsg: StudioMessage = {
        id: nextId(),
        role: "assistant",
        content: data.message,
        timestamp: new Date(),
        profileUpdated: data.profile_updated,
        updateNotes: data.update_notes,
        classification: data.classification,
        trace: data.trace,
      };

      const newMessages = [...messages, userMsg, assistantMsg];
      setMessages(newMessages);

      // Update session state from server response
      if (data.session_state_updates) {
        const u = data.session_state_updates;
        setSessionState((prev) => ({
          refinement_focus: u.refinement_focus ?? prev.refinement_focus,
          accepted_this_session: [...prev.accepted_this_session, ...(u.accepted || [])],
          rejected_this_session: [...prev.rejected_this_session, ...(u.rejected || [])],
          unresolved_uncertainties: [
            ...prev.unresolved_uncertainties.filter((x: string) => !(u.resolved_uncertainties || []).includes(x)),
            ...(u.new_uncertainties || []),
          ],
          correction_count: prev.correction_count + (data.classification?.intents?.includes("profile_refinement") ? 1 : 0),
          confirmation_count: prev.confirmation_count + (data.classification?.intents?.includes("profile_confirmation") ? 1 : 0),
        }));
      } else if (data.classification) {
        // Update counts even without explicit session updates
        setSessionState((prev) => ({
          ...prev,
          correction_count: prev.correction_count + (data.classification.intents.includes("profile_refinement") ? 1 : 0),
          confirmation_count: prev.confirmation_count + (data.classification.intents.includes("profile_confirmation") ? 1 : 0),
        }));
      }

      if (data.profile_updated) {
        toast.success("Voice profile refined", {
          description: data.update_notes || "Your feedback has been stored.",
        });
        loadSummary();
      }
      // Auto-persist after each exchange
      setMessages((prev) => {
        setSessionState((ss) => {
          persistSession(prev, ss);
          return ss;
        });
        return prev;
      });
    } catch (e: any) {
      console.error("Voice studio error:", e);
      toast.error(displayError(e, "Failed to get response"));
      const errorMsg: StudioMessage = {
        id: nextId(),
        role: "assistant",
        content: "I wasn't able to process that. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading, loadSummary, sessionState, persistSession]);

  const clearConversation = useCallback(() => {
    setMessages([]);
    setSessionState({ ...initialSession });
    workspace.clearSession();
  }, [workspace.clearSession]);

  return {
    messages,
    isLoading,
    summary,
    isSummaryLoading,
    sessionState,
    sendMessage,
    loadSummary,
    clearConversation,
    isSessionLoading: workspace.isLoading,
    isRestored: workspace.isRestored,
    isSaving: workspace.isSaving,
    lastSaved: workspace.lastSaved,
  };
}
