import { useState } from "react";
import {
  Mic2, RefreshCw, Send, ChevronDown, BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

/* ── tiny helpers ── */
function MetricDot({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="text-center">
      <p className="text-lg font-semibold text-foreground">{value}</p>
      <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

function KVLine({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex items-baseline gap-2 text-sm">
      <span className="text-muted-foreground shrink-0">{label}:</span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}

function PillList({ items, className }: { items: string[]; className?: string }) {
  if (!items?.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((t, i) => (
        <span key={i} className="text-xs bg-accent/8 text-accent/80 px-2.5 py-1 rounded-full">
          {t}
        </span>
      ))}
    </div>
  );
}

/* ════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════ */
export default function VoiceProfileTab({
  profile,
  entries,
  isAnalyzing,
  isPreviewing,
  previewText,
  previewProvenance,
  previewTopic,
  setPreviewTopic,
  onAnalyze,
  onPreview,
  onUpload,
}: Props) {
  const [showProvenance, setShowProvenance] = useState(false);
  const confidence = profile?.overall_confidence ?? 0;
  const stage = profile?.confidence_stage ?? "insufficient_evidence";
  const stageLabel = getConfidenceLabel(stage);

  return (
    <div className="space-y-12 max-w-[1100px] mx-auto">

      {/* ─── 1. HEADER / PROFILE SUMMARY ─── */}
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

        {/* confidence bar */}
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

      {/* ─── 2. CORE INSIGHTS (always visible) ─── */}
      {profile && (
        <section className="space-y-8">

          {/* A. Tone Profile */}
          {profile.tone_profile && typeof profile.tone_profile.warmth === "number" && (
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
                  <MetricDot key={key} value={`${profile.tone_profile[key] ?? "—"}/10`} label={label} />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground pt-2 border-t border-border/30">
                {profile.tone_profile.invitational_vs_accusatory && (
                  <span>{profile.tone_profile.invitational_vs_accusatory}</span>
                )}
                {profile.tone_profile.conversational_vs_declarative && (
                  <span>{profile.tone_profile.conversational_vs_declarative}</span>
                )}
                {profile.tone_profile.above_audience_or_among && (
                  <span>{profile.tone_profile.above_audience_or_among}</span>
                )}
              </div>
            </div>
          )}

          {/* B. Core Identity */}
          {profile.core_identity && Object.keys(profile.core_identity).length > 0 && (
            <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Core Identity
              </h3>
              <div className="grid sm:grid-cols-2 gap-2">
                <KVLine label="Mode" value={profile.core_identity.primary_preaching_mode} />
                <KVLine label="Architecture" value={profile.core_identity.dominant_architecture} />
                <KVLine label="Audience" value={profile.core_identity.audience_relationship ? `Speaks ${profile.core_identity.audience_relationship} the congregation` : ""} />
                <KVLine label="Vocabulary" value={profile.core_identity.vocabulary_level} />
              </div>
              <PillList items={profile.core_identity.strongest_burdens} className="pt-2" />
            </div>
          )}

          {/* C. Confidence Breakdown */}
          {profile.category_confidence && (
            <div className="rounded-2xl bg-card/50 border border-border/40 p-6 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Confidence Breakdown
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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

      {/* ─── 3. COLLAPSIBLE DEEP ANALYSIS ─── */}
      {profile && (
        <Accordion type="multiple" className="space-y-2">

          {/* Phrasebook */}
          {profile.phrasebook && (
            <AccordionItem value="phrasebook" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
              <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                Phrasebook
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-5 space-y-4">
                {profile.phrasebook.verified_signatures?.length > 0 && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Verified Signatures</p>
                    <div className="space-y-1.5">
                      {profile.phrasebook.verified_signatures.map((p: any, i: number) => (
                        <p key={i} className="text-sm text-foreground">
                          <span className="italic">"{p.phrase}"</span>
                          <span className="text-xs text-muted-foreground ml-2">({p.occurrences || "?"}×)</span>
                        </p>
                      ))}
                    </div>
                  </div>
                )}
                {profile.phrasebook.emerging_phrases?.length > 0 && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Emerging</p>
                    <div className="space-y-1">
                      {profile.phrasebook.emerging_phrases.slice(0, 5).map((p: any, i: number) => (
                        <p key={i} className="text-sm text-foreground/70 italic">"{p.phrase}"</p>
                      ))}
                    </div>
                  </div>
                )}
                {profile.phrasebook.audience_address_patterns?.length > 0 && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Congregation Address</p>
                    <PillList items={profile.phrasebook.audience_address_patterns} />
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Structural DNA */}
          {profile.structural_profile?.dominant_architecture && (
            <AccordionItem value="structure" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
              <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                Structure DNA
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-5 space-y-2">
                <KVLine label="Architecture" value={profile.structural_profile.dominant_architecture} />
                <KVLine label="Development" value={profile.structural_profile.development_style} />
                <KVLine label="Scripture Placement" value={profile.structural_profile.scripture_placement} />
                <KVLine label="Climax" value={profile.structural_profile.climax_behavior} />
                {profile.structural_profile.opening_patterns?.length > 0 && (
                  <div className="pt-2">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1.5">Opening Patterns</p>
                    {profile.structural_profile.opening_patterns.map((p: any, i: number) => (
                      <p key={i} className="text-sm text-foreground">{p.pattern}</p>
                    ))}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          )}

          {/* Theological Center */}
          {profile.theme_map?.primary_burdens?.length > 0 && (
            <AccordionItem value="theology" className="rounded-2xl border border-border/40 bg-card/30 overflow-hidden px-1">
              <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
                Theological Center of Gravity
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-5 space-y-3">
                {profile.theme_map.primary_burdens.map((b: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="text-[10px] uppercase text-muted-foreground w-20 shrink-0">{b.centrality}</span>
                    <span className="text-foreground">{b.theme}</span>
                    <span className="text-xs text-muted-foreground ml-auto">({b.evidence_count})</span>
                  </div>
                ))}
                {profile.theme_map.doctrinal_anchors?.length > 0 && (
                  <PillList items={profile.theme_map.doctrinal_anchors} className="pt-2" />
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
          <Mic2 className="h-6 w-6 text-accent mx-auto" />
          <h3 className="text-lg font-semibold text-foreground">Preview My Voice</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Enter a topic and hear how a paragraph sounds in your preaching voice.
          </p>
        </div>

        <div className="flex gap-2 max-w-xl mx-auto">
          <Input
            value={previewTopic}
            onChange={e => setPreviewTopic(e.target.value)}
            placeholder="e.g., The power of prayer, Walking by faith…"
            className="h-12 flex-1 rounded-xl"
            onKeyDown={e => e.key === "Enter" && onPreview()}
          />
          <Button
            onClick={onPreview}
            disabled={isPreviewing || !previewTopic.trim() || entries.length < 1}
            className="bg-accent text-accent-foreground hover:bg-accent/90 gap-2 h-12 rounded-xl px-6"
          >
            {isPreviewing ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <><Send className="h-4 w-4" /> Preview</>
            )}
          </Button>
        </div>

        {previewText && (
          <div className="max-w-xl mx-auto space-y-3">
            <div className="rounded-xl bg-muted/20 border border-border/30 p-5">
              <p className="text-sm text-foreground leading-relaxed italic">"{previewText}"</p>
              <p className="text-xs text-muted-foreground mt-3">
                Generated from {profile?.total_uploads_analyzed || entries.length} entries · {stageLabel.label}
              </p>
            </div>

            {previewProvenance && (
              <button
                onClick={() => setShowProvenance(prev => !prev)}
                className="w-full flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
              >
                <span>Generation breakdown</span>
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showProvenance && "rotate-180")} />
              </button>
            )}

            {showProvenance && previewProvenance && (
              <div className="rounded-xl border border-border/30 bg-muted/10 p-5 space-y-4 text-xs">
                {/* Sermons referenced */}
                {previewProvenance.sermons_referenced?.length > 0 && (
                  <div>
                    <p className="font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      Sermons Referenced ({previewProvenance.total_sermons_in_digest})
                    </p>
                    {previewProvenance.sermons_referenced.map((s: any, i: number) => (
                      <div key={i} className="flex justify-between py-1 text-foreground">
                        <span>{s.title}</span>
                        <span className="text-muted-foreground">{s.word_count?.toLocaleString()} words</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Voice traits */}
                {previewProvenance.voice_traits_used && Object.keys(previewProvenance.voice_traits_used).length > 0 && (
                  <div>
                    <p className="font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Voice Traits Applied</p>
                    <div className="grid grid-cols-2 gap-1">
                      {Object.entries(previewProvenance.voice_traits_used).map(([k, v]) => (
                        <div key={k} className="flex justify-between py-0.5">
                          <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}</span>
                          <span className="text-foreground">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Phrases injected */}
                {previewProvenance.phrases_injected?.length > 0 && (
                  <div>
                    <p className="font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Phrases Used</p>
                    {previewProvenance.phrases_injected.map((p: any, i: number) => (
                      <p key={i} className="text-foreground py-0.5 italic">"{p.phrase}" <span className="not-italic text-muted-foreground">({p.occurrences}×)</span></p>
                    ))}
                  </div>
                )}

                {/* Gaps */}
                {previewProvenance.what_was_missing?.length > 0 && (
                  <div className="pt-2 border-t border-border/30">
                    <p className="font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Gaps</p>
                    {previewProvenance.what_was_missing.map((m: string, i: number) => (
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
