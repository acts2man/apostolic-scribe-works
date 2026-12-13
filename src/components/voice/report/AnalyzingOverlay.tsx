import { useState, useEffect } from "react";

const ANALYSIS_PHASES = [
  "Detecting entry patterns…",
  "Analyzing cadence and intensity…",
  "Measuring revelation style…",
  "Building preaching mind profile…",
  "Evaluating application logic…",
  "Refining intensity curve…",
  "Mapping governing frameworks…",
  "Calibrating voice model…",
];

/**
 * Laid over the report's hero while the messages are being read. The line under
 * the ring walks through what the reading covers; it is not a progress measure.
 */
export default function AnalyzingOverlay({ count }: { count: number }) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPhase(p => (p + 1) % ANALYSIS_PHASES.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="mx-rover" role="status">
      <div>
        <div className="mx-ring" />
        <p>{ANALYSIS_PHASES[phase]}</p>
        <small>Reading your {count === 1 ? "message" : `${count} messages`}</small>
      </div>
    </div>
  );
}
