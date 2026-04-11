import { useState } from "react";
import {
  RefreshCw, ChevronDown, BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import PremiumPromptInput from "@/components/ui/premium-prompt-input";
import { Progress } from "@/components/ui/progress";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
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

function KVLine({ label, value }: { label: string; value: string }) {
  if (!value || value === "unknown") return null;
  return (
    <div className="flex items-baseline gap-2 text-sm">
      <span className="text-muted-foreground shrink-0">{label}:</span>
      <span className="text-foreground capitalize">{value.replace(/_/g, " ")}</span>
    </div>
  );
}

function PillList({ items, className }: { items: string[]; className?: string }) {
  if (!items?.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((t, i) => (
        <span key={i} className="text-xs bg-accent/8 text-accent/80 px-2.5 py-1 rounded-full capitalize">
          {t.replace(/_/g, " ")}
        </span>
      ))}
    </div>
  );
}

function ToneBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-lg font-semibold text-foreground">{value}/10</p>
      <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════ */
export default function VoiceProfileTab({
  profile, entries, isAnalyzing, isPreviewing,
  previewText, previewProvenance, previewTopic,
  setPreviewTopic, onAnalyze, onPreview, onUpload,
}: Props) {
  const [showBreakdown, setShowBreakdown] = useState(false);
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

  return (
    <div className="space-y-12 max-w-[1100px] mx-auto">

      {/* ─── 1. HEADER ─── */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Your Preaching Profile
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {profile
                ? `${profile.total_uploads_analyzed} uploads · ${profile.total_words_analyzed?.toLocaleString()} words analyzed`
                : `${entries.length} entr${entries.length !== 1 ? "ies" : "y"} uploaded — not yet analyzed`}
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

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{stageLabel.label}</span>
            <span className="text-foreground font-medium">{confidence}%</span>
          </div>
          <Progress value={confidence} className="h-1.5" />
          <p className="text-xs text-muted-foreground">
            {!profile
              ? "Run an analysis to build your profile from uploaded content."
              : stage === "insufficient_evidence"
              ? "Upload more sermons to strengthen the model."
              : stage === "early_pattern" || stage === "emerging"
              ? "Patterns are forming — more content will sharpen accuracy."
              : "Your voice model is well-established."}
          </p>
        </div>
      </section>

      {/* ─── 2. CORE PREACHING INTELLIGENCE ─── */}
      {profile && (
        <section className="space-y-5">

          {/* Opening Style */}
          <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Opening Style
            </h3>
            <KVLine label="Dominant Pattern" value={ci.dominant_opening} />
            {sp.opening_style?.observed_patterns?.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {sp.opening_style.observed_patterns.slice(0, 3).map((p: any, i: number) => (
                  <p key={i} className="text-sm text-foreground/80">
                    <span className="text-accent mr-1.5">→</span>{p.pattern}
                    <span className="text-xs text-muted-foreground ml-2">({p.status})</span>
                  </p>
                ))}
              </div>
            )}
            {sp.opening_style?.audience_connection_method && (
              <KVLine label="Connection" value={sp.opening_style.audience_connection_method} />
            )}
          </div>

          {/* Revelation Flow */}
          <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Revelation Flow
            </h3>
            <KVLine label="Method" value={ci.revelation_method} />
            {tm.revelation_style?.revelation_pacing && (
              <KVLine label="Pacing" value={tm.revelation_style.revelation_pacing} />
            )}
            {tm.revelation_style?.thought_discovery_style && (
              <KVLine label="Discovery" value={tm.revelation_style.thought_discovery_style} />
            )}
            {tm.revelation_style?.observed_methods?.length > 0 && (
              <div className="space-y-1 pt-1">
                {tm.revelation_style.observed_methods.slice(0, 3).map((m: any, i: number) => (
                  <p key={i} className="text-sm text-foreground/80">
                    <span className="text-accent mr-1.5">→</span>{m.method}
                    <span className="text-xs text-muted-foreground ml-2">({m.status || `${m.evidence_count}×`})</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Scripture Handling */}
          <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Scripture Handling
            </h3>
            <KVLine label="Approach" value={ci.scripture_approach} />
            {dv.scripture_handling?.scripture_placement && (
              <KVLine label="Placement" value={dv.scripture_handling.scripture_placement} />
            )}
            {dv.scripture_handling?.explanation_depth && (
              <KVLine label="Depth" value={dv.scripture_handling.explanation_depth} />
            )}
          </div>

          {/* Application Style */}
          <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Application Style
            </h3>
            <KVLine label="Approach" value={ci.application_approach} />
            {ap.pronoun_tendency && <KVLine label="Pronoun" value={ap.pronoun_tendency} />}
            {ap.pressure_method && <KVLine label="Pressure" value={ap.pressure_method} />}
            {ap.listener_experience && <KVLine label="Listener Feels" value={ap.listener_experience} />}
          </div>

          {/* Intensity Pattern */}
          <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Intensity Pattern
            </h3>
            <KVLine label="Curve" value={ci.intensity_pattern} />
            {sp.intensity_curve?.opening_energy && <KVLine label="Opening Energy" value={sp.intensity_curve.opening_energy} />}
            {sp.intensity_curve?.peak_placement && <KVLine label="Peak" value={sp.intensity_curve.peak_placement} />}
            {sp.intensity_curve?.deceleration_style && <KVLine label="Deceleration" value={sp.intensity_curve.deceleration_style} />}
            {sp.intensity_curve?.wave_description && (
              <p className="text-sm text-foreground/70 italic pt-1">{sp.intensity_curve.wave_description}</p>
            )}
          </div>

          {/* Altar Call Tendency */}
          <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Altar Call Tendency
            </h3>
            <KVLine label="Style" value={ac.dominant_style} />
            {ac.draw_method && <KVLine label="Draw" value={ac.draw_method} />}
            <div className="flex gap-4 text-xs text-muted-foreground pt-1">
              {ac.deceleration_before_call && <span>✓ Decelerates before call</span>}
              {ac.burden_revisited && <span>✓ Revisits burden</span>}
              {ac.categories_addressed && <span>✓ Addresses groups</span>}
            </div>
          </div>

          {/* Tone Profile */}
          {tp && typeof tp.warmth === "number" && (
            <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Tone Profile
              </h3>
              <div className="flex items-center justify-around">
                {[
                  { key: "warmth", label: "Warmth" },
                  { key: "urgency", label: "Urgency" },
                  { key: "directness", label: "Directness" },
                  { key: "tenderness", label: "Tenderness" },
                  { key: "confrontation", label: "Confrontation" },
                ].map(({ key, label }) => (
                  <ToneBar key={key} value={tp[key] ?? 0} label={label} />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground pt-2 border-t border-border/30">
                {tp.posture && <span className="capitalize">{tp.posture}</span>}
                {tp.delivery && <span className="capitalize">{tp.delivery}</span>}
                {tp.audience_position && <span className="capitalize">Speaks {tp.audience_position.replace(/_/g, " ")}</span>}
              </div>
            </div>
          )}

          {/* Burden Patterns */}
          {tm.burden_pattern?.recurring_burdens?.length > 0 && (
            <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Core Burdens
              </h3>
              {tm.burden_pattern.recurring_burdens.map((b: any, i: number) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="text-[10px] uppercase text-muted-foreground w-20 shrink-0">{b.frequency}</span>
                  <span className="text-foreground capitalize">{b.burden.replace(/_/g, " ")}</span>
                  <span className="text-xs text-muted-foreground ml-auto">({b.evidence_count}×)</span>
                </div>
              ))}
            </div>
          )}

          {/* Confidence Breakdown */}
          {profile.category_confidence && (
            <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Confidence Breakdown
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {Object.entries(profile.category_confidence)
                  .filter(([k]) => k !== "overall")
                  .map(([key, stageVal]) => {
                    const l = getConfidenceLabel(stageVal as string);
                    return (
                      <div key={key} className="text-center py-2">
                        <p className="text-[11px] text-muted-foreground capitalize mb-0.5">
                          {key.replace(/_/g, " ")}
                        </p>
                        <p className="text-xs font-medium text-foreground">{l.label}</p>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ─── 3. COLLAPSIBLE: Signature Language + Guidance ─── */}
      {profile && (
        <Accordion type="multiple" className="space-y-2">
          {/* Signature Language (small section) */}
          {pb.verified_phrases?.length > 0 && (
            <AccordionItem value="signature" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
              <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                Signature Language <span className="text-xs font-normal text-muted-foreground ml-2">(low priority — 5% weight)</span>
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-5 space-y-3">
                <p className="text-xs text-muted-foreground">
                  These phrases may appear naturally, but they do not define your voice. Your voice is defined by how you build truth.
                </p>
                {pb.verified_phrases.slice(0, 5).map((p: any, i: number) => (
                  <p key={i} className="text-sm text-foreground">
                    <span className="italic">"{p.phrase}"</span>
                    <span className="text-xs text-muted-foreground ml-2">({p.occurrences}×)</span>
                  </p>
                ))}
                {pb.audience_address_patterns?.length > 0 && (
                  <div className="pt-2">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1.5">Congregation Address</p>
                    <PillList items={pb.audience_address_patterns} />
                  </div>
                )}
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
      )}

      {/* ─── 4. PREVIEW MY VOICE ─── */}
      <section className="rounded-2xl bg-card/50 border border-border/40 p-8 space-y-5">
        <div className="text-center space-y-1">
          <h3 className="text-lg font-semibold text-foreground">Preview My Voice</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Enter a topic and hear how it sounds in your preaching voice.
          </p>
        </div>

        {/* Mode selector */}
        <div className="flex justify-center gap-2">
          {[
            { key: "opening", label: "Opening" },
            { key: "mid_message", label: "Mid-Message" },
            { key: "closing", label: "Closing" },
            { key: "altar_call", label: "Altar Call" },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setPreviewMode(key)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-full transition-colors",
                previewMode === key
                  ? "bg-accent/20 text-accent font-medium"
                  : "bg-muted/20 text-muted-foreground hover:text-foreground"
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
              <p className="text-xs text-muted-foreground mt-3">
                Generated from {profile?.total_uploads_analyzed || entries.length} entries · {stageLabel.label} · {previewMode.replace("_", " ")} mode
              </p>
            </div>

            {previewProvenance && (
              <button
                onClick={() => setShowBreakdown(prev => !prev)}
                className="w-full flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
              >
                <span>Generation breakdown</span>
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showBreakdown && "rotate-180")} />
              </button>
            )}

            {showBreakdown && previewProvenance && (
              <div className="rounded-xl border border-border/30 bg-muted/10 p-5 space-y-3 text-xs">
                {previewProvenance.burden_detected && (
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Burden Detected</span>
                    <span className="text-foreground text-right max-w-[60%]">{previewProvenance.burden_detected}</span>
                  </div>
                )}
                {previewProvenance.opening_pattern && previewProvenance.opening_pattern !== "unknown" && (
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Opening Pattern</span>
                    <span className="text-foreground capitalize">{previewProvenance.opening_pattern.replace(/_/g, " ")}</span>
                  </div>
                )}
                {previewProvenance.revelation_direction && previewProvenance.revelation_direction !== "unknown" && (
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Revelation Direction</span>
                    <span className="text-foreground capitalize">{previewProvenance.revelation_direction.replace(/_/g, " ")}</span>
                  </div>
                )}
                {previewProvenance.scripture_logic && previewProvenance.scripture_logic !== "unknown" && (
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Scripture Logic</span>
                    <span className="text-foreground capitalize">{previewProvenance.scripture_logic.replace(/_/g, " ")}</span>
                  </div>
                )}
                {previewProvenance.intensity_level && (
                  <div className="flex justify-between py-1">
                    <span className="text-muted-foreground">Intensity Level</span>
                    <span className="text-foreground capitalize">{previewProvenance.intensity_level}</span>
                  </div>
                )}

                {previewProvenance.gaps?.length > 0 && (
                  <div className="pt-2 border-t border-border/30">
                    <p className="font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Gaps</p>
                    {previewProvenance.gaps.map((m: string, i: number) => (
                      <p key={i} className="text-muted-foreground">• {m}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
