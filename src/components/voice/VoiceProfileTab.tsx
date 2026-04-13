import { useState } from "react";
import {
  RefreshCw, ChevronDown, BarChart3, BookOpen, Flame, Lightbulb,
  BookMarked, ArrowRight, Target, TrendingUp, Heart, Quote,
  Brain, Puzzle, Layers, Compass, Scale, Network,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import { Progress } from "@/components/ui/progress";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { VoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import { cn } from "@/lib/utils";

interface Props {
  profile: VoiceProfile | null;
  entries: { length: number };
  isAnalyzing: boolean;
  isPreviewing: boolean;
  previewText: string;
  previewProvenance: any;
  previewTopic: string;
  setPreviewTopic: (v: string) => void;
  onAnalyze: () => void;
  onPreview: () => void;
  onUpload: () => void;
}

/* ── Helpers ── */

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs bg-accent/8 text-accent/80 px-2.5 py-1 rounded-full capitalize">
      {children}
    </span>
  );
}

function IntelCard({
  icon: Icon, title, summary, chips,
}: {
  icon: React.ElementType;
  title: string;
  summary?: string;
  chips?: string[];
}) {
  return (
    <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3 transition-all hover:border-accent/20 hover:shadow-soft">
      <div className="flex items-center gap-2.5">
        <Icon className="h-4 w-4 text-accent shrink-0" />
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      </div>
      {summary && (
        <p className="text-sm text-foreground/80 leading-relaxed">{summary}</p>
      )}
      {chips && chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {chips.slice(0, 5).map((c, i) => (
            <Chip key={i}>{typeof c === "string" ? c.replace(/_/g, " ") : String(c)}</Chip>
          ))}
        </div>
      )}
    </div>
  );
}

function ProvenanceLine({ label, value }: { label: string; value?: string }) {
  if (!value || value === "unknown") return null;
  return (
    <div className="flex justify-between items-baseline py-1.5 border-b border-border/20 last:border-0">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-foreground text-xs text-right max-w-[60%] capitalize">{value.replace(/_/g, " ")}</span>
    </div>
  );
}

/* ── Extractors ── */

function extractChips(obj: any, keys: string[]): string[] {
  if (!obj) return [];
  const result: string[] = [];
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v !== "unknown") result.push(v);
    if (Array.isArray(v)) {
      v.forEach((item: any) => {
        if (typeof item === "string") result.push(item);
        else if (item?.pattern) result.push(item.pattern);
        else if (item?.method) result.push(item.method);
        else if (item?.burden) result.push(item.burden);
      });
    }
  }
  return [...new Set(result)].slice(0, 5);
}

function extractSummary(obj: any, fallbackKey: string): string {
  if (!obj) return "";
  if (typeof obj === "string") return obj.replace(/_/g, " ");
  if (obj.summary) return obj.summary;
  if (obj[fallbackKey] && typeof obj[fallbackKey] === "string") return obj[fallbackKey].replace(/_/g, " ");
  return "";
}

/* ════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════ */
export default function VoiceProfileTab({
  profile, entries, isAnalyzing, isPreviewing,
  previewText, previewProvenance, previewTopic,
  setPreviewTopic, onAnalyze, onPreview, onUpload,
}: Props) {
  const [showNotes, setShowNotes] = useState(false);
  const [previewMode, setPreviewMode] = useState<string>("opening");
  const confidence = profile?.overall_confidence ?? 0;
  const stage = profile?.confidence_stage ?? "insufficient_evidence";
  const stageLabel = getConfidenceLabel(stage);

  const ci = profile?.core_identity || {};
  const sp = profile?.structural_profile || {};
  const tp = profile?.tone_profile || {};
  const tm = profile?.theme_map || {};
  const ap = profile?.application_style || {};
  const ac = profile?.altar_call_profile || {};
  const pb = profile?.phrasebook || {};
  const dv = profile?.delivery_variation || {};
  const pm = profile?.preaching_mind || {} as any;

  // Derive quick traits from profile data
  const quickTraits: string[] = [];
  if (ci.scripture_approach) quickTraits.push("Scripture-rooted");
  if (ci.revelation_method) quickTraits.push("Revelation-driven");
  if (ci.intensity_pattern) quickTraits.push("Progressive intensity");
  if (ci.application_approach) quickTraits.push(ci.application_approach.replace(/_/g, " "));
  const traits = quickTraits.slice(0, 3);

  return (
    <div className="space-y-12 max-w-[1100px] mx-auto">

      {/* ═══════════════════════════════════════════════
          SECTION A — HERO SUMMARY
          ═══════════════════════════════════════════════ */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Preaching Profile
            </h2>
            <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
              A living profile of how your messages are built, how truth is revealed, and how your voice moves from burden to response.
            </p>
          </div>
          <Button
            onClick={onAnalyze}
            disabled={isAnalyzing || entries.length < 1}
            variant="outline"
            className="gap-2 border-accent/30 text-accent hover:bg-accent/5 shrink-0"
          >
            {isAnalyzing ? (
              <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Analyzing…</>
            ) : (
              <><BarChart3 className="h-3.5 w-3.5" /> {profile ? "Re-Analyze" : "Analyze My Voice"}</>
            )}
          </Button>
        </div>

        {/* Confidence bar */}
        <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Voice Confidence</p>
              <p className="text-3xl font-bold text-foreground mt-1">{confidence}<span className="text-lg text-muted-foreground">%</span></p>
            </div>
            <p className={cn("text-sm font-medium", stageLabel.color)}>{stageLabel.label}</p>
          </div>
          <Progress value={confidence} className="h-1.5" />

          {profile && traits.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              {traits.map((t, i) => (
                <Chip key={i}>{t}</Chip>
              ))}
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            {!profile
              ? "Run an analysis to build your profile from uploaded content."
              : stage === "insufficient_evidence"
              ? "Upload more sermons to strengthen the model."
              : stage === "early_pattern" || stage === "emerging"
              ? "Patterns are forming — more content will sharpen accuracy."
              : "Your voice model is well-established."}
          </p>

          {!profile && (
            <p className="text-xs text-muted-foreground">
              {entries.length} entr{entries.length !== 1 ? "ies" : "y"} uploaded — not yet analyzed
            </p>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          SECTION B — CORE INTELLIGENCE GRID
          ═══════════════════════════════════════════════ */}
      {profile && (
        <section className="space-y-5">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Core Preaching Intelligence
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <IntelCard
              icon={BookOpen}
              title="Opening Style"
              summary={extractSummary(ci.dominant_opening, "dominant_opening")}
              chips={extractChips(sp.opening_style, ["observed_patterns"])}
            />
            <IntelCard
              icon={Flame}
              title="Burden Pattern"
              summary="The spiritual burdens that repeatedly drive your preaching."
              chips={extractChips(tm.burden_pattern, ["recurring_burdens"])}
            />
            <IntelCard
              icon={Lightbulb}
              title="Revelation Flow"
              summary={extractSummary(ci.revelation_method, "revelation_method")}
              chips={extractChips(tm.revelation_style, ["observed_methods"])}
            />
            <IntelCard
              icon={BookMarked}
              title="Scripture Handling"
              summary={extractSummary(ci.scripture_approach, "scripture_approach")}
              chips={extractChips(dv.scripture_handling, ["scripture_placement", "explanation_depth"])}
            />
            <IntelCard
              icon={Target}
              title="Application Style"
              summary={extractSummary(ci.application_approach, "application_approach")}
              chips={[ap.pronoun_tendency, ap.pressure_method, ap.listener_experience].filter(Boolean)}
            />
            <IntelCard
              icon={TrendingUp}
              title="Intensity Pattern"
              summary={sp.intensity_curve?.wave_description || extractSummary(ci.intensity_pattern, "intensity_pattern")}
              chips={[sp.intensity_curve?.opening_energy, sp.intensity_curve?.peak_placement, sp.intensity_curve?.deceleration_style].filter(Boolean)}
            />
          </div>

          {/* Tone profile inline */}
          {tp && typeof tp.warmth === "number" && (
            <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Tone Profile</h3>
              <div className="grid grid-cols-5 gap-3">
                {[
                  { key: "warmth", label: "Warmth" },
                  { key: "urgency", label: "Urgency" },
                  { key: "directness", label: "Directness" },
                  { key: "tenderness", label: "Tenderness" },
                  { key: "confrontation", label: "Confrontation" },
                ].map(({ key, label }) => (
                  <div key={key} className="text-center">
                    <p className="text-lg font-semibold text-foreground">{tp[key] ?? 0}<span className="text-xs text-muted-foreground">/10</span></p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          SECTION B2 — PREACHING MIND ENGINE
          ═══════════════════════════════════════════════ */}
      {profile && (pm.entry_pattern?.dominant_pattern || pm.revelation_development?.dominant_method || pm.governing_metaphors?.dominant_framework) && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Brain className="h-3.5 w-3.5 text-accent" />
              Preaching Mind Engine
            </h3>
            <p className="text-xs text-muted-foreground/70">How you think, reason, and build truth — deeper than how you sound.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <IntelCard
              icon={Compass}
              title="Entry Pattern"
              summary={pm.entry_pattern?.how_burden_enters || extractSummary(pm.entry_pattern?.dominant_pattern, "dominant_pattern")}
              chips={extractChips(pm.entry_pattern, ["observed_patterns"])}
            />
            <IntelCard
              icon={Layers}
              title="Revelation Development"
              summary={pm.revelation_development?.how_truth_unfolds || extractSummary(pm.revelation_development?.dominant_method, "dominant_method")}
              chips={extractChips(pm.revelation_development, ["observed_methods"])}
            />
            <IntelCard
              icon={Puzzle}
              title="Concept Expansion"
              summary={pm.concept_expansion?.expansion_method || extractSummary(pm.concept_expansion?.dominant_style, "dominant_style")}
              chips={[pm.concept_expansion?.dwell_time && `Dwell: ${pm.concept_expansion.dwell_time}`, ...(extractChips(pm.concept_expansion, ["observed_styles"]))].filter(Boolean)}
            />
            <IntelCard
              icon={BookMarked}
              title="Interpretive Habit"
              summary={pm.interpretive_habit?.scripture_reasoning || extractSummary(pm.interpretive_habit?.dominant_approach, "dominant_approach")}
              chips={extractChips(pm.interpretive_habit, ["observed_approaches"])}
            />
            <IntelCard
              icon={Scale}
              title="Burden Framing"
              summary={pm.burden_framing?.how_burden_crystallizes || extractSummary(pm.burden_framing?.dominant_frame, "dominant_frame")}
              chips={extractChips(pm.burden_framing, ["observed_frames"])}
            />
            <IntelCard
              icon={Network}
              title="Governing Metaphors"
              summary={pm.governing_metaphors?.how_systems_are_used || extractSummary(pm.governing_metaphors?.dominant_framework, "dominant_framework")}
              chips={pm.governing_metaphors?.recurring_frameworks?.slice(0, 4).map((f: any) => f.framework?.replace(/_/g, " ")) || []}
            />
          </div>
        </section>
      )}


      {profile && (
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Deeper Insights
          </h3>
          <Accordion type="multiple" className="space-y-2">
            {/* Transition Style */}
            <AccordionItem value="transitions" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
              <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                <div className="flex items-center gap-2.5">
                  <ArrowRight className="h-4 w-4 text-accent" />
                  Transition Style
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-5 space-y-2">
                <p className="text-xs text-muted-foreground">How you move between ideas — from explanation to confrontation, tension to revelation.</p>
                {sp.transition_style?.observed_patterns?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {sp.transition_style.observed_patterns.slice(0, 5).map((p: any, i: number) => (
                      <Chip key={i}>{typeof p === "string" ? p : p.pattern || p.method || ""}</Chip>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">Not enough data yet.</p>
                )}
              </AccordionContent>
            </AccordionItem>

            {/* Altar Call Tendency */}
            <AccordionItem value="altar" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
              <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                <div className="flex items-center gap-2.5">
                  <Heart className="h-4 w-4 text-accent" />
                  Altar Call Tendency
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-5 space-y-3">
                <p className="text-xs text-muted-foreground">How your messages typically resolve or call for response.</p>
                {ac.dominant_style && (
                  <p className="text-sm text-foreground capitalize">{String(ac.dominant_style).replace(/_/g, " ")}</p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {ac.draw_method && <Chip>{ac.draw_method}</Chip>}
                  {ac.deceleration_before_call && <Chip>Decelerates before call</Chip>}
                  {ac.burden_revisited && <Chip>Revisits burden</Chip>}
                  {ac.categories_addressed && <Chip>Addresses groups</Chip>}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Signature Language */}
            {pb.verified_phrases?.length > 0 && (
              <AccordionItem value="signature" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
                <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                  <div className="flex items-center gap-2.5">
                    <Quote className="h-4 w-4 text-accent" />
                    <span>Signature Language</span>
                    <span className="text-[10px] font-normal text-muted-foreground ml-1">(low priority)</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-5 pb-5 space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Occasional recognizable language tendencies. These don't define your voice — how you build truth does.
                  </p>
                  {pb.verified_phrases.slice(0, 4).map((p: any, i: number) => (
                    <p key={i} className="text-sm text-foreground/80 italic">"{p.phrase}"</p>
                  ))}
                </AccordionContent>
              </AccordionItem>
            )}

            {/* Upload Guidance */}
            {profile.upload_guidance?.length > 0 && (
              <AccordionItem value="guidance" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
                <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                  Recommended Next Uploads
                </AccordionTrigger>
                <AccordionContent className="px-5 pb-5 space-y-2">
                  {profile.upload_guidance.map((g: string, i: number) => (
                    <p key={i} className="text-sm text-foreground flex items-start gap-2">
                      <span className="text-accent mt-0.5">→</span> {g}
                    </p>
                  ))}
                  <Button onClick={onUpload} variant="outline" size="sm" className="mt-3 gap-2 border-accent/30 text-accent">
                    Upload Now
                  </Button>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          SECTION D — PREVIEW MY VOICE
          ═══════════════════════════════════════════════ */}
      <section className="rounded-2xl bg-card/50 border border-border/40 p-8 space-y-6">
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold text-foreground">Preview My Voice</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Enter a topic or burden and hear how a message may begin in your preaching style.
          </p>
        </div>

        {/* Mode selector */}
        <div className="flex justify-center gap-2 flex-wrap">
          {[
            { key: "opening", label: "Opening Paragraph" },
            { key: "mid_message", label: "Mid-Message Paragraph" },
            { key: "closing", label: "Closing Paragraph" },
            { key: "altar_call", label: "Altar Call Paragraph" },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setPreviewMode(key)}
              className={cn(
                "text-xs px-3.5 py-1.5 rounded-full transition-colors",
                previewMode === key
                  ? "bg-accent/15 text-accent font-medium border border-accent/30"
                  : "bg-muted/20 text-muted-foreground hover:text-foreground border border-transparent"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <PremiumPromptInput
          value={previewTopic}
          onChange={setPreviewTopic}
          onSubmit={onPreview}
          isLoading={isPreviewing}
          disabled={entries.length < 1}
          placeholder="e.g., The power of prayer, Walking by faith…"
        />

        {previewText && (
          <div className="max-w-xl mx-auto space-y-3">
            <div className="rounded-xl bg-muted/20 border border-border/30 p-5">
              <p className="text-sm text-foreground leading-relaxed italic whitespace-pre-line">"{previewText}"</p>
              <p className="text-[11px] text-muted-foreground mt-3">
                {previewMode.replace(/_/g, " ")} mode · {stageLabel.label}
              </p>
            </div>

            {/* Provenance breakdown — clean labels */}
            {previewProvenance && (
              <>
                <div className="rounded-xl border border-border/30 bg-card/30 p-5 space-y-1">
                  <ProvenanceLine label="Burden Detected" value={previewProvenance.burden_detected} />
                  <ProvenanceLine label="Opening Pattern Used" value={previewProvenance.opening_pattern} />
                  <ProvenanceLine label="Revelation Direction" value={previewProvenance.revelation_direction} />
                  <ProvenanceLine label="Scripture Logic" value={previewProvenance.scripture_logic} />
                  <ProvenanceLine label="Intensity Level" value={previewProvenance.intensity_level} />
                </div>

                {/* Generation Notes — collapsed */}
                {(previewProvenance.gaps?.length > 0 || previewProvenance.source_notes) && (
                  <button
                    onClick={() => setShowNotes(prev => !prev)}
                    className="w-full flex items-center justify-center gap-2 text-[11px] text-muted-foreground hover:text-foreground transition-colors py-1.5"
                  >
                    <span>Generation Notes</span>
                    <ChevronDown className={cn("h-3 w-3 transition-transform", showNotes && "rotate-180")} />
                  </button>
                )}

                {showNotes && previewProvenance.gaps?.length > 0 && (
                  <div className="rounded-xl border border-border/20 bg-muted/10 p-4 space-y-1 text-xs text-muted-foreground">
                    {previewProvenance.gaps.map((m: string, i: number) => (
                      <p key={i}>• {m}</p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
