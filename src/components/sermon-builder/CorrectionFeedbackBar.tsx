import { useState } from "react";
import { ThumbsUp, ThumbsDown, ChevronDown, Send, Loader2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCorrectionMemory } from "@/hooks/useCorrectionMemory";

interface Props {
  sermonId?: string | null;
  scriptureRefs?: string[];
  sourceFeature?: string;
}

const QUICK_CORRECTIONS = [
  { tag: "too_generic", label: "Too generic", icon: "📋" },
  { tag: "not_my_voice", label: "Not my voice", icon: "🗣" },
  { tag: "too_shallow", label: "Too shallow", icon: "🌊" },
  { tag: "wrong_doctrine", label: "Wrong doctrine", icon: "⚠️" },
  { tag: "wrong_opening", label: "Wrong opening", icon: "🚪" },
  { tag: "too_fast", label: "Too fast", icon: "⚡" },
  { tag: "weak_revelation", label: "Weak revelation", icon: "💡" },
  { tag: "missed_framework", label: "Missed framework", icon: "🏗️" },
  { tag: "wrong_application", label: "Wrong application", icon: "🎯" },
];

const QUICK_APPROVALS = [
  { tag: "feels_right", label: "This feels right", icon: "✅" },
  { tag: "sounds_like_me", label: "Sounds like me", icon: "🎤" },
  { tag: "good_doctrine", label: "Good doctrine", icon: "📖" },
  { tag: "good_depth", label: "Good depth", icon: "🔍" },
];

export default function CorrectionFeedbackBar({ sermonId, scriptureRefs, sourceFeature }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [showDetailedFeedback, setShowDetailedFeedback] = useState(false);
  const [detailedText, setDetailedText] = useState("");
  const { submitQuickFeedback, submitDetailedFeedback, isSubmitting } = useCorrectionMemory();

  const handleQuick = async (tag: string) => {
    await submitQuickFeedback(tag, {
      sermonId,
      scriptureRefs,
      sourceFeature: sourceFeature || "sermon_builder",
    });
  };

  const handleDetailed = async () => {
    if (!detailedText.trim()) return;
    await submitDetailedFeedback(detailedText, {
      sermonId,
      scriptureRefs,
      sourceFeature: sourceFeature || "sermon_builder",
    });
    setDetailedText("");
    setShowDetailedFeedback(false);
  };

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <MessageSquare className="h-4 w-4 text-accent" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Quick Feedback</p>
            <p className="text-xs text-muted-foreground">Help the system learn and improve</p>
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-border/30 pt-4">
          {/* Approval buttons */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ThumbsUp className="h-3 w-3" /> What worked
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_APPROVALS.map((item) => (
                <button
                  key={item.tag}
                  onClick={() => handleQuick(item.tag)}
                  disabled={isSubmitting}
                  className="text-xs px-3 py-1.5 rounded-full bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors flex items-center gap-1 disabled:opacity-50"
                >
                  <span>{item.icon}</span> {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Correction buttons */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <ThumbsDown className="h-3 w-3" /> What needs work
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CORRECTIONS.map((item) => (
                <button
                  key={item.tag}
                  onClick={() => handleQuick(item.tag)}
                  disabled={isSubmitting}
                  className="text-xs px-3 py-1.5 rounded-full bg-muted/30 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors flex items-center gap-1 disabled:opacity-50"
                >
                  <span>{item.icon}</span> {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Detailed feedback toggle */}
          <div className="pt-2 border-t border-border/20">
            {!showDetailedFeedback ? (
              <button
                onClick={() => setShowDetailedFeedback(true)}
                className="text-xs text-accent hover:underline"
              >
                Give detailed feedback →
              </button>
            ) : (
              <div className="space-y-2">
                <Textarea
                  value={detailedText}
                  onChange={(e) => setDetailedText(e.target.value)}
                  placeholder="What specifically felt wrong? What would you change? What pattern should the system preserve or avoid?"
                  className="text-sm min-h-[80px]"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleDetailed}
                    disabled={isSubmitting || !detailedText.trim()}
                    className="bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5 text-xs"
                  >
                    {isSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                    Submit Correction
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => { setShowDetailedFeedback(false); setDetailedText(""); }}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
