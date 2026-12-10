import { useState } from "react";
import { Bookmark, Check, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

export type PromoteSuggestion = {
  detected: boolean;
  kind: "knowledge_base" | "voice_preference" | "correction_memory";
  label: string;
  summary: string;
  section?: string | null;
};

interface Props {
  /** What the model itself flagged as promotable. */
  suggestion: PromoteSuggestion;
  /** The user message that triggered the suggestion (raw correction). */
  userMessage: string;
  /** The assistant message confirming understanding (used for context during classification). */
  assistantMessage: string;
  sermonId?: string | null;
  sermonTitle?: string;
}

const KIND_LABEL: Record<PromoteSuggestion["kind"], string> = {
  knowledge_base: "Knowledge base",
  voice_preference: "Voice preference",
  correction_memory: "Long-term rule",
};

/** Subtle, premium "Remember this going forward" action surfaced under
 *  assistant messages when the model detects a reusable preference/correction.
 *  Kept session-only by default — the user must intentionally promote. */
export default function PromotePanel({
  suggestion, userMessage, assistantMessage, sermonId, sermonTitle,
}: Props) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "session">("idle");
  const [savedTo, setSavedTo] = useState<string>("");
  const [confirmation, setConfirmation] = useState<string>("");

  if (!suggestion?.detected) return null;

  const handlePromote = async () => {
    setState("saving");
    try {
      const { data, error } = await invokeEdgeFunction("voice-coach", {
          action: "promote_correction",
          user_message: userMessage,
          assistant_message: assistantMessage,
          sermon_id: sermonId,
          sermon_title: sermonTitle,
          suggested_kind: suggestion.kind,
          suggested_label: suggestion.label,
          suggested_summary: suggestion.summary,
          suggested_section: suggestion.section || null,
        }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      setSavedTo(data?.saved_to || "long-term memory");
      setConfirmation(data?.confirmation || "Saved going forward.");
      setState("saved");
      toast.success("Saved going forward", {
        description: data?.confirmation || `Added to ${data?.saved_to || "long-term memory"}.`,
      });
    } catch (e: any) {
      console.error("Promote failed:", e);
      toast.error("Couldn't save that going forward", {
        description: displayError(e, "Please try again.") || "Try again in a moment.",
      });
      setState("idle");
    }
  };

  // Saved confirmation — quiet, premium chip
  if (state === "saved") {
    return (
      <div className="mt-3 pt-2.5 border-t border-accent/15">
        <div className="flex items-start gap-2 px-2.5 py-2 rounded-lg bg-accent/8 border border-accent/20">
          <div className="h-5 w-5 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Check className="h-3 w-3 text-accent" strokeWidth={3} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold text-accent">
              Saved to {savedTo}
            </p>
            <p className="text-[11px] text-foreground/75 leading-snug mt-0.5">
              {confirmation}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Kept session-only
  if (state === "session") {
    return (
      <div className="mt-3 pt-2.5 border-t border-border/10">
        <p className="text-[10px] text-muted-foreground/60 italic">
          Kept session-only. Won't carry into future messages.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 pt-2.5 border-t border-border/10">
      <div className="flex items-start gap-2.5">
        <Sparkles className="h-3.5 w-3.5 text-accent/70 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/60 mb-0.5">
            Worth remembering?
          </p>
          <p className="text-[12px] text-foreground/85 leading-snug">
            {suggestion.summary}
          </p>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted/40 text-muted-foreground/70 font-medium">
              {KIND_LABEL[suggestion.kind] || "Long-term"}
            </span>
            {suggestion.section && (
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-accent/10 text-accent font-medium">
                {suggestion.section}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-2.5">
            <button
              onClick={handlePromote}
              disabled={state === "saving"}
              className={cn(
                "text-[11px] px-2.5 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5",
                "bg-accent text-accent-foreground hover:bg-accent/90 shadow-sm",
                "disabled:opacity-60 disabled:cursor-not-allowed"
              )}
            >
              {state === "saving" ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <Bookmark className="h-3 w-3" />
                  Remember this going forward
                </>
              )}
            </button>
            <button
              onClick={() => setState("session")}
              disabled={state === "saving"}
              className="text-[11px] px-2.5 py-1.5 rounded-lg text-muted-foreground/70 hover:text-foreground hover:bg-muted/30 transition-colors"
            >
              Session only
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
