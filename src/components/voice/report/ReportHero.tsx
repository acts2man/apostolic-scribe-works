import { AlertCircle, Clock, Loader2, Upload } from "lucide-react";
import { VoiceProfile, getConfidenceLabel } from "@/hooks/useVoiceProfile";
import ConfidencePips from "./ConfidencePips";
import AnalyzingOverlay from "./AnalyzingOverlay";

const MATURITY_STAGES = [
  { max: 20, label: "Early Profile", description: "Initial patterns are being detected from your messages." },
  { max: 45, label: "Developing Profile", description: "Clear patterns are emerging. More messages will sharpen detection." },
  { max: 70, label: "Strong Profile", description: "Your preaching identity is being read clearly across multiple dimensions." },
  { max: 100, label: "Highly Refined Profile", description: "Your voice model is deeply established and adapts with high precision." },
];

function getMaturity(confidence: number) {
  return MATURITY_STAGES.find(s => confidence <= s.max) || MATURITY_STAGES[3];
}

interface Props {
  profile: VoiceProfile;
  /** How many messages are curated into voice training RIGHT NOW. */
  selectedCount: number;
  /** How many messages a re-read would take in: the curated ones, or the whole library when none are chosen. */
  readCount: number;
  canAnalyze: boolean;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  onUpload: () => void;
}

export default function ReportHero({ profile, selectedCount, readCount, canAnalyze, isAnalyzing, onAnalyze, onUpload }: Props) {
  const confidence = profile.overall_confidence ?? 0;
  const stageLabel = getConfidenceLabel(profile.confidence_stage ?? "insufficient_evidence");
  const maturity = getMaturity(confidence);
  const analyzed = profile.total_uploads_analyzed ?? 0;
  const words = profile.total_words_analyzed ?? 0;

  // Dimensions the analysis actually returned something for, rather than a
  // blanket "7 keys" claim.
  const dimensions = Object.values(profile.category_confidence || {})
    .filter(v => typeof v === "string" && v !== "insufficient_evidence").length;

  const ci = profile.core_identity || {} as any;
  const parts: string[] = [];
  if (ci.dominant_opening) parts.push(`a ${String(ci.dominant_opening).replace(/_/g, " ")} approach to openings`);
  if (ci.revelation_method) parts.push(`${String(ci.revelation_method).replace(/_/g, " ")} revelation development`);
  if (ci.application_approach) parts.push(`${String(ci.application_approach).replace(/_/g, " ")} application`);
  if (ci.intensity_pattern) parts.push(`${String(ci.intensity_pattern).replace(/_/g, " ")} intensity`);

  const lede = parts.length > 0
    ? `Your preaching shows ${parts.slice(0, 3).join(", ")}.`
    : "Your profile is still being built from the messages you've chosen.";

  // The report is only honest if it says what it read. An analysis run before
  // the current ten were curated describes a different corpus than the one the
  // builder now writes from, so say so rather than letting the number stand.
  const stale = analyzed > 0 && selectedCount > 0 && analyzed !== selectedCount;

  return (
    <section className="mx-rhero">
      {isAnalyzing && <AnalyzingOverlay count={readCount} />}

      <p className="mx-label">Voice Intelligence</p>
      <h2>How you <em>think</em>, build, and deliver truth</h2>
      <p className="mx-sum">{lede}</p>

      <div className="mx-rconf">
        <span className="mx-pc">{confidence}<sup>%</sup></span>
        <div className="mx-tier">
          <div className="mos-kb-stage"><ConfidencePips stage={profile.confidence_stage} /><span>{stageLabel.label}</span></div>
          <strong>{maturity.label}</strong>
          <small>{maturity.description}</small>
        </div>
      </div>

      <div className="mx-rstats">
        <div><b>{analyzed}</b><span>Messages read</span></div>
        <div><b>{words.toLocaleString()}</b><span>Words read</span></div>
        <div><b>{dimensions}</b><span>Dimensions read</span></div>
      </div>

      {stale && (
        <p className="mos-kb-stale">
          <AlertCircle />
          <span>
            This reading came from {analyzed} message{analyzed === 1 ? "" : "s"}, but {selectedCount} are
            teaching your voice now. Re-analyze to read the current set.
          </span>
        </p>
      )}

      <div className="mx-acts">
        <button type="button" className="mx-btn mx-lamp" onClick={onAnalyze} disabled={isAnalyzing || !canAnalyze}>
          {isAnalyzing
            ? <><Loader2 className="mos-spin" /> Reading your messages…</>
            : <><Clock /> Re-read my {readCount} messages</>}
        </button>
        <button type="button" className="mx-btn mx-onink" onClick={onUpload}><Upload /> Upload a message</button>
      </div>
    </section>
  );
}
