import { useState } from "react";
import {
  RefreshCw, ChevronDown, BarChart3, BookOpen, Flame, Lightbulb,
  BookMarked, ArrowRight, Target, TrendingUp, Heart, Quote,
  Brain, Puzzle, Layers, Compass, Scale, Network,
  Waves, Repeat, AlignLeft, Zap, Activity, ToggleRight, Timer, Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { VoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import { cn } from "@/lib/utils";

import ReportHero from "./report/ReportHero";
import AnalysisCard from "./report/AnalysisCard";
import StrengthsGrowth from "./report/StrengthsGrowth";
import SystemUsageSection from "./report/SystemUsageSection";
import RecentChanges from "./report/RecentChanges";
import AnalyzingOverlay from "./report/AnalyzingOverlay";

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

function ProvenanceLine({ label, value }: { label: string; value?: string }) {
  if (!value || value === "unknown") return null;
  return (
    <div className="flex justify-between items-baseline py-1.5 border-b border-border/20 last:border-0">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="text-foreground text-xs text-right max-w-[60%] capitalize">{value.replace(/_/g, " ")}</span>
    </div>
  );
}

/* ── Narrative builders ── */

function buildNarrative(obj: any, fallbackKey: string, template: string): string {
  if (!obj) return "";
  const val = obj.summary || obj[fallbackKey];
  if (typeof val === "string" && val !== "unknown") {
    return template.replace("{value}", val.replace(/_/g, " "));
  }
  return "";
}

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

function confidenceNote(level: string | undefined): string | undefined {
  if (!level || level === "insufficient_evidence") return "Not enough data yet — the system is still learning this dimension.";
  if (level === "early_pattern") return "A pattern is beginning to emerge.";
  if (level === "emerging") return "A clear pattern is forming with growing confidence.";
  if (level === "moderate") return "The system is moderately confident in this detection.";
  if (level === "strong" || level === "deeply_verified") return "The system is strongly detecting this pattern.";
  return undefined;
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

  const ci = profile?.core_identity || {} as any;
  const sp = profile?.structural_profile || {} as any;
  const tp = profile?.tone_profile || {} as any;
  const tm = profile?.theme_map || {} as any;
  const ap = profile?.application_style || {} as any;
  const ac = profile?.altar_call_profile || {} as any;
  const pb = profile?.phrasebook || {} as any;
  const dv = profile?.delivery_variation || {} as any;
  const pm = profile?.preaching_mind || {} as any;
  const cc = profile?.category_confidence || {} as any;

  return (
    <div className="space-y-12 max-w-[1100px] mx-auto">

      {/* ═══ SECTION A — HERO + CONTROLS ═══ */}
      {profile ? (
        <ReportHero profile={profile} />
      ) : (
        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Voice Intelligence Report
            </h2>
            <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
              Upload sermons, notes, or outlines to your Knowledge Base, then run an analysis to build your preaching identity profile.
            </p>
          </div>
          <div className="rounded-2xl bg-card/50 border border-border/40 p-8 text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              {entries.length} entr{entries.length !== 1 ? "ies" : "y"} uploaded — not yet analyzed
            </p>
          </div>
        </section>
      )}

      {/* Analyze button */}
      <div className="flex justify-end">
        <Button
          onClick={onAnalyze}
          disabled={isAnalyzing || entries.length < 1}
          variant="outline"
          className="gap-2 border-accent/30 text-accent hover:bg-accent/5"
        >
          {isAnalyzing ? (
            <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Analyzing…</>
          ) : (
            <><BarChart3 className="h-3.5 w-3.5" /> {profile ? "Re-Analyze" : "Analyze My Voice"}</>
          )}
        </Button>
      </div>

      {/* ═══ ANALYZING OVERLAY ═══ */}
      {isAnalyzing && <AnalyzingOverlay />}

      {/* ═══ SECTION B — CORE ANALYSIS GRID ═══ */}
      {profile && !isAnalyzing && (
        <section className="space-y-5">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Voice Analysis
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnalysisCard
              icon={BookOpen}
              title="Entry Pattern"
              narrative={
                buildNarrative(ci, "dominant_opening", "You tend to enter messages through {value}.")
                || "How you begin messages — the system is still learning your entry style."
              }
              traits={extractChips(sp.opening_style, ["observed_patterns"])}
              confidenceNote={confidenceNote(cc.structural)}
            />
            <AnalysisCard
              icon={Lightbulb}
              title="Revelation Style"
              narrative={
                buildNarrative(ci, "revelation_method", "Truth unfolds in your preaching through {value}.")
                || "How you develop and reveal truth across a message."
              }
              traits={extractChips(tm.revelation_style, ["observed_methods"])}
              confidenceNote={confidenceNote(cc.theological)}
            />
            <AnalysisCard
              icon={Flame}
              title="Burden Pattern"
              narrative="The spiritual burdens that repeatedly drive and anchor your preaching."
              traits={extractChips(tm.burden_pattern, ["recurring_burdens"])}
            />
            <AnalysisCard
              icon={BookMarked}
              title="Scripture Handling"
              narrative={
                buildNarrative(ci, "scripture_approach", "Your handling of scripture follows a {value} approach.")
                || "How you engage, explain, and build from the text."
              }
              traits={extractChips(dv.scripture_handling, ["scripture_placement", "explanation_depth"])}
            />
            <AnalysisCard
              icon={Target}
              title="Application Style"
              narrative={
                buildNarrative(ci, "application_approach", "You apply truth through {value} methods.")
                || "How truth gets applied — diagnostic, corrective, identity-based, or invitational."
              }
              traits={[ap.pronoun_tendency, ap.pressure_method, ap.listener_experience].filter(Boolean)}
              confidenceNote={confidenceNote(cc.application)}
            />
            <AnalysisCard
              icon={TrendingUp}
              title="Intensity Curve"
              narrative={
                sp.intensity_curve?.wave_description
                || buildNarrative(ci, "intensity_pattern", "Your messages tend toward {value}.")
                || "How intensity builds and resolves across a message."
              }
              traits={[sp.intensity_curve?.opening_energy, sp.intensity_curve?.peak_placement, sp.intensity_curve?.deceleration_style].filter(Boolean)}
            />
          </div>

          {/* Tone profile */}
          {tp && typeof tp.warmth === "number" && (
            <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Tone Profile</h3>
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

      {/* ═══ SECTION C — PREACHING MIND ENGINE ═══ */}
      {profile && !isAnalyzing && (pm.entry_pattern?.dominant_pattern || pm.revelation_development?.dominant_method || pm.governing_metaphors?.dominant_framework) && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Brain className="h-3.5 w-3.5 text-accent" />
              Preaching Mind Engine
            </h3>
            <p className="text-xs text-muted-foreground/70">How you think, reason, and build truth — deeper than how you sound.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnalysisCard
              icon={Compass}
              title="Concept Entry"
              narrative={pm.entry_pattern?.how_burden_enters || `Your dominant entry pattern is ${String(pm.entry_pattern?.dominant_pattern || "").replace(/_/g, " ")}.`}
              traits={extractChips(pm.entry_pattern, ["observed_patterns"])}
            />
            <AnalysisCard
              icon={Layers}
              title="Revelation Development"
              narrative={pm.revelation_development?.how_truth_unfolds || `Truth develops primarily through ${String(pm.revelation_development?.dominant_method || "").replace(/_/g, " ")}.`}
              traits={extractChips(pm.revelation_development, ["observed_methods"])}
            />
            <AnalysisCard
              icon={Puzzle}
              title="Concept Expansion"
              narrative={pm.concept_expansion?.expansion_method || `You expand concepts through ${String(pm.concept_expansion?.dominant_style || "").replace(/_/g, " ")}.`}
              traits={[pm.concept_expansion?.dwell_time && `Dwell: ${pm.concept_expansion.dwell_time}`, ...(extractChips(pm.concept_expansion, ["observed_styles"]))].filter(Boolean)}
            />
            <AnalysisCard
              icon={BookMarked}
              title="Interpretive Habit"
              narrative={pm.interpretive_habit?.scripture_reasoning || `Your interpretive approach tends toward ${String(pm.interpretive_habit?.dominant_approach || "").replace(/_/g, " ")}.`}
              traits={extractChips(pm.interpretive_habit, ["observed_approaches"])}
            />
            <AnalysisCard
              icon={Scale}
              title="Burden Framing"
              narrative={pm.burden_framing?.how_burden_crystallizes || `Burdens crystallize through ${String(pm.burden_framing?.dominant_frame || "").replace(/_/g, " ")}.`}
              traits={extractChips(pm.burden_framing, ["observed_frames"])}
            />
            <AnalysisCard
              icon={Network}
              title="Governing Frameworks"
              narrative={pm.governing_metaphors?.how_systems_are_used || `Your reasoning builds on ${String(pm.governing_metaphors?.dominant_framework || "").replace(/_/g, " ")} frameworks.`}
              traits={pm.governing_metaphors?.recurring_frameworks?.slice(0, 4).map((f: any) => f.framework?.replace(/_/g, " ")) || []}
            />
          </div>
        </section>
      )}

      {/* ═══ SECTION C2 — CADENCE + DELIVERY MODELING ═══ */}
      {profile && !isAnalyzing && profile.cadence_profile?.sentence_rhythm && (
        <section className="space-y-5">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Waves className="h-3.5 w-3.5 text-accent" />
              Cadence + Delivery
            </h3>
            <p className="text-xs text-muted-foreground/70">How your voice moves — rhythm, pacing, pressure, repetition, and delivery shifts.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnalysisCard
              icon={Activity}
              title="Sentence Rhythm"
              narrative={
                profile.cadence_profile.sentence_rhythm?.dominant_rhythm
                  ? `Your delivery moves with a ${String(profile.cadence_profile.sentence_rhythm.dominant_rhythm).replace(/_/g, " ")} rhythm, ${profile.cadence_profile.sentence_rhythm.impact_shortening ? "shortening sentences for impact" : "maintaining consistent flow"}.`
                  : "How your sentences move — length variation, impact patterns, and flow."
              }
              traits={[
                profile.cadence_profile.sentence_rhythm?.avg_sentence_length,
                profile.cadence_profile.sentence_rhythm?.short_long_ratio,
                profile.cadence_profile.sentence_rhythm?.impact_shortening && "impact shortening",
                profile.cadence_profile.sentence_rhythm?.flowing_layered && "flowing layers",
              ].filter(Boolean)}
              confidenceNote={confidenceNote(
                profile.cadence_profile.sentence_rhythm?.confidence_score >= 50 ? "moderate" : profile.cadence_profile.sentence_rhythm?.confidence_score >= 25 ? "early_pattern" : "insufficient_evidence"
              )}
            />
            <AnalysisCard
              icon={Repeat}
              title="Repetition Mechanics"
              narrative={
                profile.cadence_profile.repetition_mechanics?.repetition_frequency
                  ? `You use ${String(profile.cadence_profile.repetition_mechanics.repetition_frequency).replace(/_/g, " ")} repetition for ${String(profile.cadence_profile.repetition_mechanics.repetition_purpose || "emphasis").replace(/_/g, " ")}.`
                  : "How and why you repeat — for rhythm, doctrine, conviction, or response."
              }
              traits={[
                profile.cadence_profile.repetition_mechanics?.repetition_type,
                profile.cadence_profile.repetition_mechanics?.escalation_pattern && profile.cadence_profile.repetition_mechanics.escalation_pattern !== "none" && `${profile.cadence_profile.repetition_mechanics.escalation_pattern} escalation`,
                profile.cadence_profile.repetition_mechanics?.spacing,
              ].filter(Boolean)}
            />
            <AnalysisCard
              icon={AlignLeft}
              title="Clause Stacking"
              narrative={
                profile.cadence_profile.clause_stacking?.uses_multi_clause
                  ? `You build through ${String(profile.cadence_profile.clause_stacking.stacking_style || "layered").replace(/_/g, " ")} clause stacking${profile.cadence_profile.clause_stacking.long_to_short_shift ? ", moving from layered thought to short striking statements" : ""}.`
                  : "Whether you stack linked statements and cascade explanations."
              }
              traits={[
                profile.cadence_profile.clause_stacking?.stacking_style,
                profile.cadence_profile.clause_stacking?.typical_stack_depth,
                profile.cadence_profile.clause_stacking?.long_to_short_shift && "long-to-short shifts",
              ].filter(Boolean)}
            />
            <AnalysisCard
              icon={Zap}
              title="Emphasis Placement"
              narrative={
                profile.cadence_profile.emphasis_placement?.emphasis_position
                  ? `Strong declarative emphasis tends to land ${String(profile.cadence_profile.emphasis_placement.emphasis_position).replace(/_/g, " ")} in your sections, with ${String(profile.cadence_profile.emphasis_placement.declarative_frequency || "moderate").replace(/_/g, " ")} frequency.`
                  : "Where your strong declarations land and how they interact with repetition."
              }
              traits={[
                profile.cadence_profile.emphasis_placement?.emphasis_style,
                profile.cadence_profile.emphasis_placement?.emphasis_position,
              ].filter(Boolean)}
            />
            <AnalysisCard
              icon={TrendingUp}
              title="Pressure Curve"
              narrative={
                profile.cadence_profile.pressure_curve?.section_pattern
                  ? `Your messages follow a ${String(profile.cadence_profile.pressure_curve.section_pattern).replace(/_/g, " ")} pressure pattern with ${String(profile.cadence_profile.pressure_curve.release_style || "gradual").replace(/_/g, " ")} release.`
                  : "How intensity builds and releases across your sections."
              }
              traits={[
                profile.cadence_profile.pressure_curve?.paragraph_build,
                profile.cadence_profile.pressure_curve?.build_method,
                profile.cadence_profile.pressure_curve?.release_style,
              ].filter(Boolean)}
            />
            <AnalysisCard
              icon={ToggleRight}
              title="Delivery Mode Shifts"
              narrative={
                profile.cadence_profile.delivery_mode_shifts?.dominant_mode
                  ? `You operate primarily in ${String(profile.cadence_profile.delivery_mode_shifts.dominant_mode).replace(/_/g, " ")} mode, shifting ${String(profile.cadence_profile.delivery_mode_shifts.shift_frequency || "moderately").replace(/_/g, " ")}.`
                  : "How you shift between teaching, pressing, revelatory, and pastoral modes."
              }
              traits={profile.cadence_profile.delivery_mode_shifts?.detected_modes?.slice(0, 4) || []}
            />
          </div>
        </section>
      )}

      {/* ═══ SECTION D — STRENGTHS + GROWTH ═══ */}
      {profile && !isAnalyzing && <StrengthsGrowth profile={profile} />}

      {/* ═══ SECTION E — SYSTEM USAGE + RECENT CHANGES ═══ */}
      {profile && !isAnalyzing && (
        <>
          <SystemUsageSection />
          <RecentChanges profile={profile} />
        </>
      )}

      {/* ═══ SECTION F — DEEPER INSIGHTS ═══ */}
      {profile && !isAnalyzing && (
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

      {/* ═══ SECTION G — PREVIEW MY VOICE ═══ */}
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
                {previewMode.replace(/_/g, " ")} mode · {getConfidenceLabel(profile?.confidence_stage ?? "insufficient_evidence").label}
              </p>
            </div>

            {/* Provenance breakdown */}
            {previewProvenance && (
              <>
                <div className="rounded-xl border border-border/30 bg-card/30 p-5 space-y-1">
                  <ProvenanceLine label="Burden Detected" value={previewProvenance.burden_detected} />
                  <ProvenanceLine label="Opening Pattern Used" value={previewProvenance.opening_pattern} />
                  <ProvenanceLine label="Revelation Direction" value={previewProvenance.revelation_direction} />
                  <ProvenanceLine label="Scripture Logic" value={previewProvenance.scripture_logic} />
                  <ProvenanceLine label="Intensity Level" value={previewProvenance.intensity_level} />
                </div>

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
