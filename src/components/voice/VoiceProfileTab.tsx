import { useState, type ReactNode } from "react";
import {
  AlignLeft, Anchor, ArrowRight, BarChart3, BookOpen, ChevronDown, Compass, Flame,
  Layers, Lightbulb, Loader2, Mic, Network, PenLine, Repeat, Upload, Waves, Zap,
} from "lucide-react";
import { VoiceProfile } from "@/hooks/useVoiceProfile";

import ReportHero from "./report/ReportHero";
import AnalysisCard from "./report/AnalysisCard";
import StrengthsGrowth from "./report/StrengthsGrowth";
import SystemUsageSection from "./report/SystemUsageSection";
import RecentChanges from "./report/RecentChanges";
import AnalyzingOverlay from "./report/AnalyzingOverlay";

interface Props {
  profile: VoiceProfile | null;
  entries: { length: number };
  /** How many messages are curated into voice training right now. */
  selectedCount: number;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  onUpload: () => void;
}

/* ── Helpers ── */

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
  if (!level) return undefined;
  if (level === "insufficient_evidence") return "Not enough evidence yet in the messages you've chosen.";
  if (level === "early_pattern") return "A pattern is beginning to show.";
  if (level === "emerging") return "A clear pattern is forming.";
  if (level === "moderate") return "Read with moderate confidence.";
  if (level === "strong") return "Read strongly and repeatedly.";
  if (level === "deeply_verified") return "Verified across your messages.";
  return undefined;
}

function scoreToStage(score: number | undefined): string | undefined {
  if (typeof score !== "number") return undefined;
  if (score >= 75) return "strong";
  if (score >= 50) return "moderate";
  if (score >= 25) return "early_pattern";
  return "insufficient_evidence";
}

/* ── The report's sections. One is open at a time; only those the reading has something for are offered. ── */
type SectionKey = "mind" | "pattern" | "tone" | "cadence" | "stand" | "deeper";
const SECTION_LABEL: Record<SectionKey, string> = {
  mind: "Preaching Mind", pattern: "Message Pattern", tone: "Tone",
  cadence: "Cadence + Delivery", stand: "What Stands Out", deeper: "Deeper Insights",
};
const SECTION_LEDE: Partial<Record<SectionKey, string>> = {
  mind: "How you reason your way to truth — the layer underneath how you sound.",
  pattern: "How a message begins, unfolds, handles the text, and lands.",
  tone: "The register your preaching holds, read across your messages.",
  cadence: "How your voice moves — rhythm, pacing, pressure, repetition, and delivery shifts.",
};

/** One row of the Deeper Insights list: a heading that opens and closes what is under it. */
function Fold({ id, icon: Icon, title, open, onToggle, children }: {
  id: string; icon: React.ElementType; title: string; open: boolean; onToggle: () => void; children: ReactNode;
}) {
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={`mos-kb-fold-${id}`} onClick={onToggle}>
        <Icon />{title}<ChevronDown />
      </button>
      {open && <div className="mx-in" id={`mos-kb-fold-${id}`}>{children}</div>}
    </>
  );
}

/* ════════════════════════════════════════════════════════
   VOICE INTELLIGENCE REPORT
   ════════════════════════════════════════════════════════ */
export default function VoiceProfileTab({
  profile, entries, selectedCount, isAnalyzing, onAnalyze, onUpload,
}: Props) {
  const [section, setSection] = useState<SectionKey | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const toggle = (k: string) => setOpen(o => ({ ...o, [k]: !o[k] }));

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
  const cp = profile?.cadence_profile || {} as any;

  const hasMind = Boolean(
    pm.entry_pattern?.dominant_pattern
    || pm.revelation_development?.dominant_method
    || pm.governing_metaphors?.dominant_framework,
  );
  const hasTone = typeof tp.warmth === "number";
  const hasCadence = Boolean(cp.sentence_rhythm);
  const readCount = selectedCount || entries.length;

  /* ── Not analyzed yet ── */
  if (!profile) {
    return (
      <section className="mx-rhero">
        {isAnalyzing && <AnalyzingOverlay count={readCount} />}
        <p className="mx-label">Voice Intelligence</p>
        <h2>Read how you <em>think</em>, build, and deliver truth</h2>
        <p className="mx-sum">
          The report studies the messages you've chosen for voice training and maps your entry patterns,
          revelation development, governing frameworks, cadence, and altar call — the reasoning underneath
          the words, not just the words.
        </p>
        <div className="mx-rstats mos-kb-two">
          <div><b>{selectedCount}</b><span>Teaching your voice</span></div>
          <div><b>{entries.length}</b><span>In your library</span></div>
        </div>
        <div className="mx-acts">
          <button type="button" className="mx-btn mx-lamp" onClick={onAnalyze} disabled={isAnalyzing || entries.length < 1}>
            {isAnalyzing
              ? <><Loader2 className="mos-spin" /> Reading your messages…</>
              : <><BarChart3 /> Build my report</>}
          </button>
          {entries.length < 1 && (
            <button type="button" className="mx-btn mx-onink" onClick={onUpload}><Upload /> Upload a message first</button>
          )}
        </div>
      </section>
    );
  }

  const available: SectionKey[] = [
    ...(hasMind ? ["mind" as const] : []), "pattern",
    ...(hasTone ? ["tone" as const] : []), ...(hasCadence ? ["cadence" as const] : []),
    "stand", "deeper",
  ];
  const current: SectionKey = section && available.includes(section) ? section : available[0];

  let body: ReactNode = null;

  /* ═══ PREACHING MIND ENGINE — first, because it is the point ═══
     This sat fifth on the old page, under cards about word choice. How a
     preacher reasons is the thing the system is actually trying to match,
     so it leads. */
  if (current === "mind") {
    body = (
      <div className="mx-rgrid">
        <AnalysisCard
          icon={Compass}
          title="Concept Entry"
          narrative={pm.entry_pattern?.how_burden_enters || `Your dominant entry pattern is ${String(pm.entry_pattern?.dominant_pattern || "").replace(/_/g, " ")}.`}
          traits={extractChips(pm.entry_pattern, ["observed_patterns"])}
        />
        <AnalysisCard
          icon={Lightbulb}
          title="Revelation Development"
          narrative={pm.revelation_development?.how_truth_unfolds || `Truth develops primarily through ${String(pm.revelation_development?.dominant_method || "").replace(/_/g, " ")}.`}
          traits={extractChips(pm.revelation_development, ["observed_methods"])}
        />
        <AnalysisCard
          icon={Anchor}
          title="Concept Expansion"
          narrative={pm.concept_expansion?.expansion_method || `You expand concepts through ${String(pm.concept_expansion?.dominant_style || "").replace(/_/g, " ")}.`}
          traits={[pm.concept_expansion?.dwell_time && `Dwell: ${pm.concept_expansion.dwell_time}`, ...extractChips(pm.concept_expansion, ["observed_styles"])].filter(Boolean)}
        />
        <AnalysisCard
          icon={BookOpen}
          title="Interpretive Habit"
          narrative={pm.interpretive_habit?.scripture_reasoning || `Your interpretive approach tends toward ${String(pm.interpretive_habit?.dominant_approach || "").replace(/_/g, " ")}.`}
          traits={extractChips(pm.interpretive_habit, ["observed_approaches"])}
        />
        <AnalysisCard
          icon={Flame}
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
    );
  }

  /* ═══ MESSAGE PATTERN ═══ */
  if (current === "pattern") {
    body = (
      <div className="mx-rgrid">
        <AnalysisCard
          icon={Compass}
          title="Entry Pattern"
          narrative={
            buildNarrative(ci, "dominant_opening", "You tend to enter messages through {value}.")
            || "How you begin — still being read from your messages."
          }
          traits={extractChips(sp.opening_style, ["observed_patterns"])}
          stage={cc.structural}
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
          stage={cc.theological}
          confidenceNote={confidenceNote(cc.theological)}
        />
        <AnalysisCard
          icon={Flame}
          title="Burden Pattern"
          narrative={
            tm.burden_pattern?.burden_introduction_style
            || "The spiritual burdens that repeatedly drive and anchor your preaching."
          }
          traits={extractChips(tm.burden_pattern, ["recurring_burdens"])}
        />
        <AnalysisCard
          icon={BookOpen}
          title="Scripture Handling"
          narrative={
            buildNarrative(ci, "scripture_approach", "Your handling of scripture follows a {value} approach.")
            || "How you engage, explain, and build from the text."
          }
          traits={extractChips(dv.scripture_handling, ["scripture_placement", "explanation_depth"])}
        />
        <AnalysisCard
          icon={PenLine}
          title="Application Style"
          narrative={
            buildNarrative(ci, "application_approach", "You apply truth through {value} methods.")
            || "How truth gets applied — diagnostic, corrective, identity-based, or invitational."
          }
          traits={[ap.pronoun_tendency, ap.pressure_method, ap.listener_experience].filter(Boolean)}
          stage={cc.application}
          confidenceNote={confidenceNote(cc.application)}
        />
        <AnalysisCard
          icon={Zap}
          title="Intensity Curve"
          narrative={
            sp.intensity_curve?.wave_description
            || buildNarrative(ci, "intensity_pattern", "Your messages tend toward {value}.")
            || "How intensity builds and resolves across a message."
          }
          traits={[sp.intensity_curve?.opening_energy, sp.intensity_curve?.peak_placement, sp.intensity_curve?.deceleration_style].filter(Boolean)}
        />
      </div>
    );
  }

  /* ═══ TONE ═══ */
  if (current === "tone") {
    body = (
      <div className="mx-rtone">
        {[
          { key: "warmth", label: "Warmth" },
          { key: "urgency", label: "Urgency" },
          { key: "directness", label: "Directness" },
          { key: "tenderness", label: "Tenderness" },
          { key: "confrontation", label: "Confrontation" },
        ].map(({ key, label }) => {
          const v = Number(tp[key] ?? 0);
          return (
            <div key={key} className="mx-t">
              <span>{label}</span>
              <b>{v}<em>/10</em></b>
              <div className="mx-m"><i style={{ width: `${Math.min(100, Math.max(0, v * 10))}%` }} /></div>
            </div>
          );
        })}
      </div>
    );
  }

  /* ═══ CADENCE + DELIVERY ═══ */
  if (current === "cadence") {
    body = (
      <div className="mx-rgrid">
        <AnalysisCard
          icon={AlignLeft}
          title="Sentence Rhythm"
          narrative={
            cp.sentence_rhythm?.dominant_rhythm
              ? `Your delivery moves with a ${String(cp.sentence_rhythm.dominant_rhythm).replace(/_/g, " ")} rhythm, ${cp.sentence_rhythm.impact_shortening ? "shortening sentences for impact" : "maintaining consistent flow"}.`
              : "How your sentences move — length variation, impact patterns, and flow."
          }
          traits={[
            cp.sentence_rhythm?.avg_sentence_length,
            cp.sentence_rhythm?.short_long_ratio,
            cp.sentence_rhythm?.impact_shortening && "impact shortening",
            cp.sentence_rhythm?.flowing_layered && "flowing layers",
          ].filter(Boolean)}
          stage={scoreToStage(cp.sentence_rhythm?.confidence_score)}
          confidenceNote={confidenceNote(scoreToStage(cp.sentence_rhythm?.confidence_score))}
        />
        <AnalysisCard
          icon={Repeat}
          title="Repetition Mechanics"
          narrative={
            cp.repetition_mechanics?.repetition_frequency
              ? `You use ${String(cp.repetition_mechanics.repetition_frequency).replace(/_/g, " ")} repetition for ${String(cp.repetition_mechanics.repetition_purpose || "emphasis").replace(/_/g, " ")}.`
              : "How and why you repeat — for rhythm, doctrine, conviction, or response."
          }
          traits={[
            cp.repetition_mechanics?.repetition_type,
            cp.repetition_mechanics?.escalation_pattern && cp.repetition_mechanics.escalation_pattern !== "none" && `${cp.repetition_mechanics.escalation_pattern} escalation`,
            cp.repetition_mechanics?.spacing,
          ].filter(Boolean)}
        />
        <AnalysisCard
          icon={Layers}
          title="Clause Stacking"
          narrative={
            cp.clause_stacking?.uses_multi_clause
              ? `You build through ${String(cp.clause_stacking.stacking_style || "layered").replace(/_/g, " ")} clause stacking${cp.clause_stacking.long_to_short_shift ? ", moving from layered thought to short striking statements" : ""}.`
              : "Whether you stack linked statements and cascade explanations."
          }
          traits={[
            cp.clause_stacking?.stacking_style,
            cp.clause_stacking?.typical_stack_depth,
            cp.clause_stacking?.long_to_short_shift && "long-to-short shifts",
          ].filter(Boolean)}
        />
        <AnalysisCard
          icon={Zap}
          title="Emphasis Placement"
          narrative={
            cp.emphasis_placement?.emphasis_position
              ? `Strong declarative emphasis tends to land ${String(cp.emphasis_placement.emphasis_position).replace(/_/g, " ")} in your sections, with ${String(cp.emphasis_placement.declarative_frequency || "moderate").replace(/_/g, " ")} frequency.`
              : "Where your strong declarations land and how they interact with repetition."
          }
          traits={[
            cp.emphasis_placement?.emphasis_style,
            cp.emphasis_placement?.emphasis_position,
          ].filter(Boolean)}
        />
        <AnalysisCard
          icon={Waves}
          title="Pressure Curve"
          narrative={
            cp.pressure_curve?.section_pattern
              ? `Your messages follow a ${String(cp.pressure_curve.section_pattern).replace(/_/g, " ")} pressure pattern with ${String(cp.pressure_curve.release_style || "gradual").replace(/_/g, " ")} release.`
              : "How intensity builds and releases across your sections."
          }
          traits={[
            cp.pressure_curve?.paragraph_build,
            cp.pressure_curve?.build_method,
            cp.pressure_curve?.release_style,
          ].filter(Boolean)}
        />
        <AnalysisCard
          icon={Mic}
          title="Delivery Mode Shifts"
          narrative={
            cp.delivery_mode_shifts?.dominant_mode
              ? `You operate primarily in ${String(cp.delivery_mode_shifts.dominant_mode).replace(/_/g, " ")} mode, shifting ${String(cp.delivery_mode_shifts.shift_frequency || "moderately").replace(/_/g, " ")}.`
              : "How you shift between teaching, pressing, revelatory, and pastoral modes."
          }
          traits={cp.delivery_mode_shifts?.detected_modes?.slice(0, 4) || []}
        />
      </div>
    );
  }

  /* ═══ STRENGTHS + REFINEMENT · WHAT THIS SHAPES · RECENT ═══ */
  if (current === "stand") {
    body = (
      <>
        <StrengthsGrowth profile={profile} />
        <SystemUsageSection />
        <RecentChanges profile={profile} />
      </>
    );
  }

  /* ═══ DEEPER INSIGHTS ═══ */
  if (current === "deeper") {
    body = (
      <div className="mx-racc">
        <Fold id="transitions" icon={ArrowRight} title="Transition Style" open={!!open.transitions} onToggle={() => toggle("transitions")}>
          <p>How you move between ideas — from explanation to confrontation, tension to revelation.</p>
          {sp.transition_style?.observed_patterns?.length > 0 ? (
            sp.transition_style.observed_patterns.slice(0, 5).map((p: any, i: number) => (
              <i key={i} className="mx-s">{typeof p === "string" ? p : p.pattern || p.method || ""}</i>
            ))
          ) : (
            <p className="mos-kb-none">Not enough evidence yet.</p>
          )}
        </Fold>

        <Fold id="altar" icon={Anchor} title="Altar Call Tendency" open={!!open.altar} onToggle={() => toggle("altar")}>
          <p>How your messages typically resolve or call for response.</p>
          {ac.dominant_style && (
            <p className="mos-kb-cap">{String(ac.dominant_style).replace(/_/g, " ")}</p>
          )}
          <div className="mx-kchips">
            {ac.draw_method && <span className="mx-kc">{ac.draw_method}</span>}
            {ac.deceleration_before_call && <span className="mx-kc">Decelerates before call</span>}
            {ac.burden_revisited && <span className="mx-kc">Revisits burden</span>}
            {ac.categories_addressed && <span className="mx-kc">Addresses groups</span>}
          </div>
        </Fold>

        {pb.verified_phrases?.length > 0 && (
          <Fold id="signature" icon={PenLine} title="Signature Language" open={!!open.signature} onToggle={() => toggle("signature")}>
            <p>Recognizable language tendencies. These don't define your voice — how you build truth does.</p>
            {pb.verified_phrases.slice(0, 4).map((p: any, i: number) => (
              <i key={i} className="mx-s">“{p.phrase}”</i>
            ))}
          </Fold>
        )}

        {profile.upload_guidance?.length > 0 && (
          <Fold id="guidance" icon={Upload} title="Recommended Next Uploads" open={!!open.guidance} onToggle={() => toggle("guidance")}>
            {profile.upload_guidance.map((g: string, i: number) => (
              <p key={i}>→ {g}</p>
            ))}
            <button type="button" className="mx-btn mx-ghost mx-sm" onClick={onUpload}>Upload now</button>
          </Fold>
        )}
      </div>
    );
  }

  return (
    <>
      {/* ═══ HERO — with the re-read action and, while it runs, the overlay ═══ */}
      <ReportHero
        profile={profile}
        selectedCount={selectedCount}
        readCount={readCount}
        canAnalyze={entries.length >= 1}
        isAnalyzing={isAnalyzing}
        onAnalyze={onAnalyze}
        onUpload={onUpload}
      />

      <div className="mx-rnavc" role="group" aria-label="Report sections">
        {available.map(k => (
          <button key={k} type="button" className="mx-chip" aria-pressed={current === k} onClick={() => setSection(k)}>
            {SECTION_LABEL[k]}
          </button>
        ))}
      </div>

      {SECTION_LEDE[current] && (
        <div className="mx-rsec-h"><p className="mx-lede">{SECTION_LEDE[current]}</p></div>
      )}
      {body}
    </>
  );
}
