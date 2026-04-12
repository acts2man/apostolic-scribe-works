import { useState } from "react";
import {
  MessageSquare, Loader2, ArrowRight, RefreshCw, Check, ChevronDown, ChevronUp,
  FileText, AlignLeft, Layers, BookOpen, Copy, Pencil
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import type { StudyNote } from "@/hooks/useStudyNotes";
import {
  useNotesToMessage,
  type NoteInterpretation,
  type MessageStructure,
  type BuildType,
  type BuildMode,
} from "@/hooks/useNotesToMessage";

interface NotesToMessageFlowProps {
  notes: StudyNote[];
  scripture?: string;
  onClose: () => void;
  onSendToBuilder?: (message: { title: string; content: string; scripture_refs: string[] }) => void;
}

/* ─── Step 1: Interpretation View ─── */
function InterpretationView({
  interpretation,
  onContinue,
  onAdjust,
  isStructuring,
}: {
  interpretation: NoteInterpretation;
  onContinue: () => void;
  onAdjust: (adj: string) => void;
  isStructuring: boolean;
}) {
  const [showAdjust, setShowAdjust] = useState(false);
  const [adjustment, setAdjustment] = useState("");

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div>
        <p className="text-xs text-accent font-medium mb-1">Here's what I'm seeing in your notes…</p>
        <p className="text-sm text-foreground/85 leading-relaxed">{interpretation.summary}</p>
      </div>

      <div className="bg-accent/5 border border-accent/15 rounded-xl p-4 space-y-3">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-accent/70 font-semibold">Core Burden</span>
          <p className="text-sm text-foreground/85 mt-0.5">{interpretation.core_burden}</p>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Key Themes</span>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {interpretation.key_themes.map((t, i) => (
              <Badge key={i} variant="outline" className="text-[10px] border-accent/20 text-foreground/70">{t}</Badge>
            ))}
          </div>
        </div>

        {interpretation.repeated_ideas.length > 0 && (
          <div>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Repeated Emphases</span>
            <div className="space-y-1 mt-1">
              {interpretation.repeated_ideas.map((r, i) => (
                <p key={i} className="text-xs text-foreground/70">• {r}</p>
              ))}
            </div>
          </div>
        )}

        <div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Suggested Direction</span>
          <p className="text-sm text-foreground/80 mt-0.5">{interpretation.message_direction}</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge className="bg-muted/50 text-muted-foreground text-[10px] hover:bg-muted/50">{interpretation.tone_detected}</Badge>
          {interpretation.scripture_anchors.map((s, i) => (
            <Badge key={i} variant="outline" className="text-[10px] text-accent/70 border-accent/20">{s}</Badge>
          ))}
        </div>
      </div>

      {/* Adjust panel */}
      {showAdjust && (
        <div className="space-y-2 animate-in fade-in duration-200">
          <Textarea
            value={adjustment}
            onChange={(e) => setAdjustment(e.target.value)}
            placeholder="Describe how you'd like to adjust the direction…"
            className="min-h-[60px] text-sm resize-none rounded-xl border-border/40"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowAdjust(false)} className="text-xs h-7 rounded-lg">Cancel</Button>
            <Button
              size="sm"
              onClick={() => { if (adjustment.trim()) onAdjust(adjustment.trim()); }}
              disabled={!adjustment.trim() || isStructuring}
              className="text-xs h-7 rounded-lg bg-accent hover:bg-accent/90 text-accent-foreground"
            >
              {isStructuring ? <Loader2 className="h-3 w-3 animate-spin" /> : "Apply & Continue"}
            </Button>
          </div>
        </div>
      )}

      {!showAdjust && (
        <div className="flex gap-2">
          <Button
            onClick={onContinue}
            disabled={isStructuring}
            className="rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground gap-2 text-xs"
          >
            {isStructuring ? <Loader2 className="h-3 w-3 animate-spin" /> : <ArrowRight className="h-3 w-3" />}
            {isStructuring ? "Building structure…" : "Continue"}
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowAdjust(true)}
            className="rounded-xl text-xs gap-1.5"
          >
            <Pencil className="h-3 w-3" /> Adjust Direction
          </Button>
        </div>
      )}
    </div>
  );
}

/* ─── Step 2: Structure View ─── */
function StructureView({
  structure,
  mode,
  onModeChange,
  onBuild,
  onRegenerate,
  isBuilding,
  isRegenerating,
}: {
  structure: MessageStructure;
  mode: BuildMode;
  onModeChange: (m: BuildMode) => void;
  onBuild: (type: BuildType) => void;
  onRegenerate: () => void;
  isBuilding: boolean;
  isRegenerating: boolean;
}) {
  const [expandedSection, setExpandedSection] = useState<number | null>(null);
  const [selectedTitle, setSelectedTitle] = useState(0);

  const buildOptions: { id: BuildType; label: string; icon: React.ComponentType<any>; desc: string }[] = [
    { id: "outline", label: "Outline", icon: AlignLeft, desc: "Structured outline with points" },
    { id: "opening", label: "Opening Only", icon: BookOpen, desc: "First 2-3 paragraphs" },
    { id: "skeleton", label: "Skeleton", icon: Layers, desc: "Headings + transitions + notes" },
    { id: "full", label: "Full Message", icon: FileText, desc: "Complete manuscript" },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Title options */}
      <div>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Title</span>
        <div className="flex flex-wrap gap-2 mt-1.5">
          {structure.title_options.map((t, i) => (
            <button
              key={i}
              onClick={() => setSelectedTitle(i)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                selectedTitle === i
                  ? "border-accent bg-accent/10 text-foreground"
                  : "border-border/40 text-muted-foreground hover:border-accent/30"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Thesis */}
      <div className="bg-accent/5 border border-accent/15 rounded-xl p-4">
        <span className="text-[10px] uppercase tracking-wider text-accent/70 font-semibold">Thesis</span>
        <p className="text-sm text-foreground/85 mt-1 leading-relaxed">{structure.thesis}</p>
      </div>

      {/* Message Flow */}
      <div>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Message Flow</span>
        <div className="mt-2 space-y-1">
          {structure.message_flow.map((f, i) => (
            <div key={i} className="flex items-start gap-2">
              <span className="text-[10px] text-accent font-semibold mt-0.5 shrink-0 w-4">{i + 1}</span>
              <p className="text-xs text-foreground/75">{f}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Sections */}
      <div>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Sections</span>
        <div className="mt-2 space-y-1.5">
          {structure.sections.map((s, i) => (
            <div key={i} className="border border-border/40 rounded-xl overflow-hidden">
              <button
                onClick={() => setExpandedSection(expandedSection === i ? null : i)}
                className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">{s.heading}</span>
                  {s.key_scripture && <Badge variant="outline" className="text-[9px] text-accent/60 border-accent/15">{s.key_scripture}</Badge>}
                </div>
                {expandedSection === i ? <ChevronUp className="h-3 w-3 text-muted-foreground" /> : <ChevronDown className="h-3 w-3 text-muted-foreground" />}
              </button>
              {expandedSection === i && (
                <div className="px-4 pb-3 space-y-1.5 border-t border-border/30 pt-2">
                  <p className="text-xs text-foreground/75"><strong>Focus:</strong> {s.focus}</p>
                  <p className="text-xs text-foreground/60"><strong>From your notes:</strong> {s.notes_connection}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Opening / Closing */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-muted/30 rounded-xl p-3">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Opening</span>
          <p className="text-xs text-foreground/75 mt-0.5">{structure.opening_angle}</p>
        </div>
        <div className="bg-muted/30 rounded-xl p-3">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium">Closing</span>
          <p className="text-xs text-foreground/75 mt-0.5">{structure.closing_direction}</p>
        </div>
      </div>

      <Separator className="bg-border/30" />

      {/* Mode Toggle */}
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground/50 font-medium">Mode</span>
        {(["raw", "refined"] as BuildMode[]).map((m) => (
          <button
            key={m}
            onClick={() => onModeChange(m)}
            className={`px-3 py-1 rounded-xl text-xs font-medium transition-all ${
              mode === m ? "bg-accent text-accent-foreground" : "bg-muted/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {m === "raw" ? "Raw" : "Refined"}
          </button>
        ))}
      </div>

      {/* Build Options */}
      <div>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-medium mb-2 block">Build</span>
        <div className="grid grid-cols-2 gap-2">
          {buildOptions.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                onClick={() => onBuild(opt.id)}
                disabled={isBuilding}
                className="flex flex-col items-start gap-1 p-3 rounded-xl border border-border/40 hover:border-accent/30 hover:bg-accent/5 transition-all text-left disabled:opacity-50"
              >
                <div className="flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 text-accent" />
                  <span className="text-xs font-semibold text-foreground">{opt.label}</span>
                </div>
                <span className="text-[10px] text-muted-foreground/60">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Button variant="outline" onClick={onRegenerate} disabled={isRegenerating} className="rounded-xl text-xs gap-1.5">
        {isRegenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
        Regenerate Structure
      </Button>
    </div>
  );
}

/* ─── Step 3: Built Message View ─── */
function BuiltMessageView({
  message,
  onCopy,
  onSendToBuilder,
}: {
  message: { title: string; type: string; content: string; scripture_refs: string[] };
  onCopy: () => void;
  onSendToBuilder?: () => void;
}) {
  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{message.title}</h3>
          <Badge variant="outline" className="text-[10px] mt-1 text-muted-foreground/60">{message.type}</Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onCopy} className="rounded-xl text-xs h-7 gap-1">
            <Copy className="h-3 w-3" /> Copy
          </Button>
        </div>
      </div>

      <div className="prose prose-sm max-w-none text-foreground/85 leading-relaxed bg-muted/20 rounded-xl p-5 border border-border/30 whitespace-pre-wrap text-sm">
        {message.content}
      </div>

      {message.scripture_refs?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {message.scripture_refs.map((s, i) => (
            <Badge key={i} variant="outline" className="text-[9px] text-accent/60 border-accent/15">{s}</Badge>
          ))}
        </div>
      )}

      {onSendToBuilder && (
        <Button onClick={onSendToBuilder} className="rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground gap-2 text-xs w-full">
          <MessageSquare className="h-3.5 w-3.5" /> Open in Message Builder
        </Button>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════
   MAIN FLOW COMPONENT
   ═══════════════════════════════════════════ */

export default function NotesToMessageFlow({ notes, scripture, onClose, onSendToBuilder }: NotesToMessageFlowProps) {
  const {
    step, interpretation, structure, builtMessage, mode,
    setMode, interpret, generateStructure, buildMessage, reset,
  } = useNotesToMessage();

  const handleStart = () => interpret(notes, scripture);

  const handleContinue = () => {
    if (interpretation) generateStructure(interpretation);
  };

  const handleAdjust = (adj: string) => {
    if (interpretation) generateStructure(interpretation, adj);
  };

  const handleBuild = (type: BuildType) => {
    if (structure) buildMessage(structure, type);
  };

  const handleRegenerate = () => {
    if (interpretation) generateStructure(interpretation);
  };

  const handleCopy = () => {
    if (builtMessage) {
      navigator.clipboard.writeText(builtMessage.content);
      toast.success("Message copied to clipboard");
    }
  };

  const handleSendToBuilder = () => {
    if (builtMessage && onSendToBuilder) {
      onSendToBuilder({ title: builtMessage.title, content: builtMessage.content, scripture_refs: builtMessage.scripture_refs });
    }
  };

  if (step === "idle") {
    return (
      <Card className="border-accent/20 bg-card">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-accent/10 flex items-center justify-center">
              <MessageSquare className="h-4.5 w-4.5 text-accent" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Turn Notes Into Message</h3>
              <p className="text-xs text-muted-foreground">
                {notes.length} note{notes.length !== 1 ? "s" : ""} and highlight{notes.length !== 1 ? "s" : ""} ready to interpret
              </p>
            </div>
          </div>

          <p className="text-xs text-foreground/70 leading-relaxed">
            The system will analyze your study notes, identify the core burden and themes, then help you build a structured message from your own insights.
          </p>

          <div className="flex gap-2">
            <Button onClick={handleStart} className="rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground gap-2 text-xs">
              <MessageSquare className="h-3.5 w-3.5" /> Build Message From Notes
            </Button>
            <Button variant="ghost" onClick={onClose} className="rounded-xl text-xs text-muted-foreground">Cancel</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (step === "interpreting") {
    return (
      <Card className="border-border/40 bg-card">
        <CardContent className="p-5 flex flex-col items-center py-10 gap-3">
          <Loader2 className="h-8 w-8 text-accent animate-spin" />
          <p className="text-sm text-muted-foreground">Analyzing your notes…</p>
          <p className="text-xs text-muted-foreground/40">Looking for patterns, themes, and direction</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/40 bg-card">
      <CardContent className="p-5 space-y-5">
        {/* Step indicator */}
        <div className="flex items-center gap-2">
          <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold ${step === "interpreted" || step === "structuring" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>1</div>
          <div className={`h-px flex-1 ${["structured", "building", "built"].includes(step) ? "bg-accent" : "bg-border/40"}`} />
          <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold ${["structured", "building"].includes(step) ? "bg-accent text-accent-foreground" : step === "built" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>2</div>
          <div className={`h-px flex-1 ${step === "built" ? "bg-accent" : "bg-border/40"}`} />
          <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold ${step === "built" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>3</div>
        </div>

        {/* Step 1: Interpretation */}
        {(step === "interpreted" || step === "structuring") && interpretation && (
          <InterpretationView
            interpretation={interpretation}
            onContinue={handleContinue}
            onAdjust={handleAdjust}
            isStructuring={step === "structuring"}
          />
        )}

        {/* Step 2: Structure */}
        {(step === "structured" || step === "building") && structure && (
          <StructureView
            structure={structure}
            mode={mode}
            onModeChange={setMode}
            onBuild={handleBuild}
            onRegenerate={handleRegenerate}
            isBuilding={step === "building"}
            isRegenerating={false}
          />
        )}

        {/* Step 3: Built */}
        {step === "built" && builtMessage && (
          <BuiltMessageView
            message={builtMessage}
            onCopy={handleCopy}
            onSendToBuilder={onSendToBuilder ? handleSendToBuilder : undefined}
          />
        )}

        {/* Reset */}
        {step !== "idle" && step !== "interpreting" && (
          <Button variant="ghost" size="sm" onClick={reset} className="text-xs text-muted-foreground/50 hover:text-muted-foreground">
            Start Over
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
