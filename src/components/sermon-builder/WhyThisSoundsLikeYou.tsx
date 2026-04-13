import { useState } from "react";
import { ChevronDown, Fingerprint, Mic2, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import type { VoiceMatchData } from "@/hooks/useSermonGeneration";

interface AppliedTrait {
  category: string;
  detail: string;
}

function deriveTraits(voiceMatch?: VoiceMatchData, pipelineMeta?: any): AppliedTrait[] {
  const traits: AppliedTrait[] = [];

  if (voiceMatch?.traits_applied?.length) {
    for (const t of voiceMatch.traits_applied.slice(0, 8)) {
      const clean = String(t).replace(/_/g, " ");
      if (clean.toLowerCase().includes("opening") || clean.toLowerCase().includes("entry")) {
        traits.push({ category: "Entry Pattern", detail: clean });
      } else if (clean.toLowerCase().includes("revelation") || clean.toLowerCase().includes("unveil")) {
        traits.push({ category: "Revelation Style", detail: clean });
      } else if (clean.toLowerCase().includes("structure") || clean.toLowerCase().includes("architecture")) {
        traits.push({ category: "Structure", detail: clean });
      } else if (clean.toLowerCase().includes("application") || clean.toLowerCase().includes("diagnostic")) {
        traits.push({ category: "Application Style", detail: clean });
      } else if (clean.toLowerCase().includes("intensity") || clean.toLowerCase().includes("build") || clean.toLowerCase().includes("pressure")) {
        traits.push({ category: "Intensity", detail: clean });
      } else if (clean.toLowerCase().includes("cadence") || clean.toLowerCase().includes("rhythm") || clean.toLowerCase().includes("pacing") || clean.toLowerCase().includes("repetition")) {
        traits.push({ category: "Cadence", detail: clean });
      } else if (clean.toLowerCase().includes("doctrine") || clean.toLowerCase().includes("theological")) {
        traits.push({ category: "Doctrinal Safeguard", detail: clean });
      } else {
        traits.push({ category: "Voice Trait", detail: clean });
      }
    }
  }

  // From pipeline metadata
  if (pipelineMeta?.voice_profile_loaded) {
    if (!traits.some(t => t.category === "Voice Trait")) {
      traits.push({ category: "Voice Profile", detail: "Your full voice model was loaded and applied to this output" });
    }
  }
  if (pipelineMeta?.preaching_mind_loaded) {
    traits.push({ category: "Preaching Mind", detail: "Your cognitive patterns shaped how truth was built and expanded" });
  }
  if (pipelineMeta?.cadence_loaded) {
    traits.push({ category: "Cadence", detail: "Your delivery rhythm, pressure curve, and pacing patterns shaped this output's movement" });
  }
  if (pipelineMeta?.session_active) {
    traits.push({ category: "Session Awareness", detail: "Current session direction and corrections were preserved" });
  }
  if (pipelineMeta?.governance?.reasoning_depth_mode === "high_integrity") {
    traits.push({ category: "Doctrinal Safeguard", detail: "High-integrity mode was activated for doctrinal precision" });
  }

  // Ensure at least some meaningful traits
  if (traits.length === 0) {
    traits.push({ category: "Voice Profile", detail: "Your voice model shaped the tone, structure, and delivery of this output" });
  }

  return traits.slice(0, 8);
}

function buildSummary(voiceMatch?: VoiceMatchData, pipelineMeta?: any): string {
  const parts: string[] = [];

  if (voiceMatch) {
    if (voiceMatch.voice_match >= 70) {
      parts.push("This output closely matches your detected preaching pattern.");
    } else if (voiceMatch.voice_match >= 50) {
      parts.push("This output reflects your voice with moderate alignment.");
    }
  }

  if (pipelineMeta?.adaptive_profile_loaded) {
    parts.push("Your adaptive profile shaped structure and reasoning depth.");
  }

  if (parts.length === 0) {
    parts.push("This output was shaped by your voice intelligence profile, applying your detected patterns for entry, revelation, and application.");
  }

  return parts.join(" ");
}

const CATEGORY_COLORS: Record<string, string> = {
  "Entry Pattern": "text-blue-500",
  "Revelation Style": "text-purple-500",
  "Structure": "text-emerald-500",
  "Application Style": "text-amber-500",
  "Cadence": "text-teal-500",
  "Intensity": "text-orange-500",
  "Doctrinal Safeguard": "text-red-400",
  "Voice Profile": "text-accent",
  "Voice Trait": "text-accent",
  "Preaching Mind": "text-violet-500",
  "Session Awareness": "text-cyan-500",
};

interface Props {
  voiceMatch?: VoiceMatchData;
  pipelineMeta?: any;
  outputType?: "sermon" | "opening" | "study" | "preview";
  className?: string;
}

export default function WhyThisSoundsLikeYou({ voiceMatch, pipelineMeta, outputType = "sermon", className }: Props) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();

  const traits = deriveTraits(voiceMatch, pipelineMeta);
  const summary = buildSummary(voiceMatch, pipelineMeta);

  if (traits.length === 0) return null;

  return (
    <div className={cn("rounded-2xl bg-card/50 border border-accent/15 overflow-hidden transition-all", className)}>
      {/* Header — always visible */}
      <button
        onClick={() => setExpanded(prev => !prev)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/20 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <Fingerprint className="h-4.5 w-4.5 text-accent" />
          <div className="text-left">
            <p className="text-sm font-semibold text-foreground">Why This Sounds Like You</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {traits.length} voice trait{traits.length !== 1 ? "s" : ""} applied to this {outputType}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {voiceMatch && (
            <span className={cn(
              "text-sm font-bold",
              voiceMatch.voice_match >= 70 ? "text-green-500" : voiceMatch.voice_match >= 50 ? "text-amber-500" : "text-muted-foreground"
            )}>
              {voiceMatch.voice_match}% match
            </span>
          )}
          <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", expanded && "rotate-180")} />
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="px-6 pb-6 space-y-5 border-t border-border/30 pt-4">
          {/* Summary */}
          <p className="text-sm text-foreground/80 leading-relaxed">{summary}</p>

          {/* Applied traits grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {traits.map((trait, i) => (
              <div key={i} className="flex items-start gap-2.5 p-3 rounded-xl bg-muted/15 border border-border/20">
                <span className={cn("text-xs font-bold uppercase tracking-wider mt-0.5 shrink-0", CATEGORY_COLORS[trait.category] || "text-accent")}>
                  {trait.category}
                </span>
                <p className="text-xs text-foreground/75 leading-relaxed capitalize">{trait.detail}</p>
              </div>
            ))}
          </div>

          {/* Session note */}
          {pipelineMeta?.session_active && (
            <p className="text-[11px] text-muted-foreground italic">
              This output also reflects adjustments made in the current session.
            </p>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-border/20">
            <p className="text-[11px] text-muted-foreground">
              Generated using your current Voice Profile{pipelineMeta?.session_active ? " and active session direction" : ""}.
            </p>
            <button
              onClick={(e) => { e.stopPropagation(); navigate("/voice-profile"); }}
              className="text-xs text-accent hover:text-accent/80 transition-colors flex items-center gap-1"
            >
              View Full Profile <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
