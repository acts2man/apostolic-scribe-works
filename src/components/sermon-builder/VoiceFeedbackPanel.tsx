import { useState, useCallback } from "react";
import { MessageSquare, ThumbsUp, ThumbsDown, ChevronDown, Check, X, Send, Loader2, BookOpen, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { displayError } from "@/lib/edgeFunctionError";
import { invokeEdgeFunction, TIMEOUT } from "@/lib/invokeEdgeFunction";

interface Props {
  sermonId?: string | null;
  onRevisionSuggestion?: (action: string) => void;
}

const FEEDBACK_CATEGORIES = [
  { id: "sounds_like_me", label: "Sounds like me", icon: "✓", positive: true },
  { id: "doesnt_sound_like_me", label: "Doesn't sound like me", icon: "✗", positive: false },
  { id: "too_polished", label: "Too polished", icon: "✨", positive: false },
  { id: "too_generic", label: "Too generic", icon: "📋", positive: false },
  { id: "too_accusatory", label: "Too accusatory", icon: "⚠", positive: false },
  { id: "too_formal", label: "Too formal", icon: "🎓", positive: false },
  { id: "too_intense_early", label: "Too intense too early", icon: "🔥", positive: false },
  { id: "unfolded_too_fast", label: "Unfolded too fast", icon: "⚡", positive: false },
  { id: "not_enough_tension", label: "Not enough tension", icon: "😶", positive: false },
  { id: "not_spoken_enough", label: "Doesn't sound spoken", icon: "🗣", positive: false },
  { id: "too_point_heavy", label: "Too point-heavy", icon: "📝", positive: false },
  { id: "too_explanatory", label: "Too much explanation", icon: "📖", positive: false },
  { id: "altar_felt_off", label: "Altar felt off", icon: "🙏", positive: false },
  { id: "opening_felt_off", label: "Opening felt off", icon: "🤝", positive: false },
  { id: "transition_felt_off", label: "Transitions felt off", icon: "→", positive: false },
  { id: "good_structure_wrong_tone", label: "Good structure, wrong tone", icon: "🎵", positive: false },
  { id: "good_tone_wrong_pacing", label: "Good tone, wrong pacing", icon: "⏱", positive: false },
];

const SECTION_OPTIONS = [
  { id: "opening", label: "Opening" },
  { id: "context", label: "Context" },
  { id: "tension", label: "Tension" },
  { id: "revelation", label: "Revelation" },
  { id: "anchor", label: "Anchor Statement" },
  { id: "application", label: "Application" },
  { id: "build", label: "Prophetic Build" },
  { id: "altar", label: "Altar Call" },
  { id: "overall", label: "Overall Sermon" },
];

const SCORE_LABELS = [
  { key: "tone_score", label: "Tone" },
  { key: "cadence_score", label: "Pacing" },
  { key: "phrase_score", label: "Phrasing" },
  { key: "structure_score", label: "Structure" },
  { key: "altar_score", label: "Altar" },
];

export default function VoiceFeedbackPanel({ sermonId, onRevisionSuggestion }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [targetSection, setTargetSection] = useState("overall");
  const [selectedText, setSelectedText] = useState("");
  const [notes, setNotes] = useState("");
  const [scores, setScores] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [learningResult, setLearningResult] = useState<any>(null);
  const [showPhraseInput, setShowPhraseInput] = useState(false);
  const [phraseText, setPhraseText] = useState("");
  const [phraseIsGood, setPhraseIsGood] = useState(true);

  const toggleType = (id: string) => {
    setSelectedTypes(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
  };

  const submitFeedback = useCallback(async () => {
    if (selectedTypes.length === 0 && !notes.trim()) {
      toast.error("Select at least one feedback type or add notes");
      return;
    }
    setIsSubmitting(true);
    try {
      for (const ft of (selectedTypes.length > 0 ? selectedTypes : ["general"])) {
        const { data, error } = await invokeEdgeFunction("voice-feedback", {
            action: "submit",
            sermon_id: sermonId || null,
            feedback_type: ft,
            target_section: targetSection,
            selected_text: selectedText || null,
            notes: notes || null,
            ...scores,
          }, TIMEOUT.ANALYSIS);
        if (error) throw new Error(error.message || "Failed to submit feedback");
      }
      toast.success("Feedback recorded — the system will learn from this");
      setSelectedTypes([]);
      setNotes("");
      setSelectedText("");
      setScores({});
    } catch (e: any) {
      toast.error(displayError(e, "Failed to submit feedback"));
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedTypes, targetSection, selectedText, notes, scores, sermonId]);

  const submitPhraseFeedback = useCallback(async () => {
    if (!phraseText.trim()) return;
    setIsSubmitting(true);
    try {
      await invokeEdgeFunction("voice-feedback", {
          action: "submit",
          sermon_id: sermonId || null,
          feedback_type: phraseIsGood ? "phrase_sounds_like_me" : "phrase_not_like_me",
          selected_text: phraseText,
          target_section: targetSection,
        }, TIMEOUT.ANALYSIS);
      toast.success(phraseIsGood ? "Phrase marked as authentic" : "Phrase marked to avoid");
      setPhraseText("");
      setShowPhraseInput(false);
    } catch {
      toast.error("Failed to save phrase feedback");
    } finally {
      setIsSubmitting(false);
    }
  }, [phraseText, phraseIsGood, sermonId, targetSection]);

  const processLearning = useCallback(async () => {
    setIsProcessing(true);
    try {
      const { data, error } = await invokeEdgeFunction("voice-feedback", { action: "process" }, TIMEOUT.ANALYSIS);
      if (error) throw error;
      setLearningResult(data);
      if (data.processed === 0) {
        toast.info("No new feedback to process");
      } else {
        toast.success(`Processed ${data.processed} feedback items — voice model updated`);
      }
    } catch (e: any) {
      toast.error(displayError(e, "Failed to process feedback"));
    } finally {
      setIsProcessing(false);
    }
  }, []);

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setExpanded(prev => !prev)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <MessageSquare className="h-5 w-5 text-accent" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Voice Feedback</p>
            <p className="text-xs text-muted-foreground">Help the system learn your voice better</p>
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-5 border-t border-border/30 pt-4">
          {/* Section Target */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Which part?</label>
            <div className="flex flex-wrap gap-1.5">
              {SECTION_OPTIONS.map(s => (
                <button
                  key={s.id}
                  onClick={() => setTargetSection(s.id)}
                  className={`text-xs px-3 py-1.5 rounded-full transition-colors ${targetSection === s.id ? "bg-accent text-accent-foreground" : "bg-muted/30 text-muted-foreground hover:bg-muted/50"}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Feedback Tags */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">What happened?</label>
            <div className="flex flex-wrap gap-1.5">
              {FEEDBACK_CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => toggleType(cat.id)}
                  className={`text-xs px-3 py-1.5 rounded-full transition-colors flex items-center gap-1 ${
                    selectedTypes.includes(cat.id)
                      ? cat.positive
                        ? "bg-green-500/20 text-green-500 ring-1 ring-green-500/30"
                        : "bg-destructive/20 text-destructive ring-1 ring-destructive/30"
                      : "bg-muted/30 text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  <span>{cat.icon}</span> {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Authenticity Scores */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Rate authenticity (optional)</label>
            <div className="grid grid-cols-5 gap-2">
              {SCORE_LABELS.map(({ key, label }) => (
                <div key={key} className="text-center">
                  <p className="text-[10px] text-muted-foreground mb-1">{label}</p>
                  <div className="flex gap-0.5 justify-center">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button
                        key={n}
                        onClick={() => setScores(prev => ({ ...prev, [key]: n * 20 }))}
                        className={`w-4 h-4 rounded-sm transition-colors ${(scores[key] || 0) >= n * 20 ? "bg-accent" : "bg-muted/30"}`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Phrase Feedback */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tag a specific phrase</label>
              <button onClick={() => setShowPhraseInput(!showPhraseInput)} className="text-xs text-accent hover:underline">
                {showPhraseInput ? "Hide" : "Add phrase"}
              </button>
            </div>
            {showPhraseInput && (
              <div className="space-y-2">
                <Textarea
                  value={phraseText}
                  onChange={e => setPhraseText(e.target.value)}
                  placeholder="Paste or type a phrase from the sermon..."
                  className="text-sm min-h-[60px]"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPhraseIsGood(true)}
                    className={`text-xs px-3 py-1.5 rounded-full flex items-center gap-1 ${phraseIsGood ? "bg-green-500/20 text-green-500 ring-1 ring-green-500/30" : "bg-muted/30 text-muted-foreground"}`}
                  >
                    <ThumbsUp className="h-3 w-3" /> Sounds like me
                  </button>
                  <button
                    onClick={() => setPhraseIsGood(false)}
                    className={`text-xs px-3 py-1.5 rounded-full flex items-center gap-1 ${!phraseIsGood ? "bg-destructive/20 text-destructive ring-1 ring-destructive/30" : "bg-muted/30 text-muted-foreground"}`}
                  >
                    <ThumbsDown className="h-3 w-3" /> Not me
                  </button>
                  <Button size="sm" variant="outline" onClick={submitPhraseFeedback} disabled={isSubmitting || !phraseText.trim()} className="ml-auto text-xs">
                    {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                    Save
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Free-text notes */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">Notes (optional)</label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="What specifically felt right or wrong? What would you change?"
              className="text-sm min-h-[60px]"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2 border-t border-border/30">
            <Button onClick={submitFeedback} disabled={isSubmitting} className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5 text-xs">
              {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
              Submit Feedback
            </Button>
            <Button variant="outline" size="sm" onClick={processLearning} disabled={isProcessing} className="gap-1.5 text-xs ml-auto">
              {isProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Lightbulb className="h-3 w-3" />}
              Process & Learn
            </Button>
          </div>

          {/* Learning Result */}
          {learningResult && learningResult.processed > 0 && (
            <div className="bg-accent/5 border border-accent/20 rounded-lg p-4 space-y-3">
              <h4 className="text-xs font-semibold text-accent uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" /> What the System Learned
              </h4>
              <p className="text-sm text-foreground">{learningResult.summary}</p>
              {learningResult.changes?.length > 0 && (
                <div className="space-y-1.5">
                  {learningResult.changes.map((c: any, i: number) => (
                    <div key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <span className={`mt-0.5 shrink-0 ${c.confidence === "strong" ? "text-green-500" : c.confidence === "moderate" ? "text-amber-500" : "text-muted-foreground"}`}>
                        {c.confidence === "strong" ? "●" : c.confidence === "moderate" ? "◐" : "○"}
                      </span>
                      <span><strong>{c.layer}</strong>: {c.adjustment} — <em>{c.reason}</em></span>
                    </div>
                  ))}
                </div>
              )}
              {learningResult.new_preferences?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {learningResult.new_preferences.map((p: any, i: number) => (
                    <span key={i} className={`text-xs px-2.5 py-1 rounded-full ${p.preferred ? "bg-green-500/10 text-green-500" : "bg-destructive/10 text-destructive"}`}>
                      {p.preferred ? "✓" : "✗"} {p.content}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
